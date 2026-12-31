import type {
  AnyAction,
  AnyEntity,
  Data,
  EntityMap,
  FileValue,
  FilterDefinition,
  Records,
  SeedRecord,
  Seeds,
  Server,
  UploadOptions,
  WriteResult,
} from '../api/index.js';
import { DataError } from './data-error.js';
import { Evaluator } from './evaluate.js';
import { FileContents } from './files.js';
import type { AnyChoicesQuery, AnyInclude, AnyQuery } from './reader.js';
import { Reader } from './reader.js';
import { UserRights } from './rights.js';
import type { RowValues } from './tables.js';
import { Tables } from './tables.js';
import type { AnyPlace } from './transaction.js';
import { Transaction } from './transaction.js';

export type { Backend };
export { inMemory, seed };

type Backend<M extends EntityMap, X extends FilterDefinition, A extends string, U> = {
  /** The records as a user sees and changes them. Not for a rule: it has its `tx`. */
  dataFor(user: U): Data<M, X, A>;
  /** A change by the server's own code (a job of the night): all of it is saved, or nothing. */
  transaction<R>(run: (tx: Records<M, X>) => Promise<R>): Promise<R>;
};

/** The records an entity starts with. */
function seed<E extends AnyEntity>({ name: entity }: E, records: readonly SeedRecord<E>[]): Seeds {
  return Object.freeze({ entity, records });
}

/**
 * Runs a server in memory, for demos and tests: what is changed stays until the page is left.
 *
 * ```ts
 * const backend = inMemory(server, { seed: [seed(board, [{ id: 'b1', name: 'Supervisory board' }])] });
 * const data = backend.dataFor(user);
 * ```
 */
function inMemory<M extends EntityMap, X extends FilterDefinition, A extends string, U>(
  given: Server<M, X, A, U>,
  { seed: seeds = [] }: { seed?: readonly Seeds[] } = {},
): Backend<M, X, A, U> {
  const server = given as unknown as Server;
  const files = new FileContents();
  let tables = seeded(server, seeds, files);
  let last: Promise<unknown> = Promise.resolve();

  // One after the other: a transaction works on a copy, which takes the records' place at its end.
  const transact = <R>(run: (transaction: Transaction) => Promise<R>, user?: U): Promise<R> => {
    const result = last.then(async () => {
      const transaction = new Transaction(server, tables, files, user);

      try {
        const value = await run(transaction);

        transaction.check();

        tables = transaction.tables;
        files.keep([...transaction.keptFiles]);
        files.remove([...transaction.droppedFiles]);

        return value;
      } finally {
        transaction.end();
      }
    });

    last = result.catch(() => {});

    return result;
  };

  const dataFor = (user: U) => {
    const userId = () => given.userId?.(user);

    // On the records as they are now; a change meanwhile makes others.
    const reader = () => {
      const evaluator = new Evaluator(server.domain, tables);
      const rights = new UserRights(server, user, evaluator, userId());

      return { rights, reader: new Reader(server, evaluator, rights) };
    };

    const write = async <R>(
      run: (transaction: Transaction, rights: UserRights) => Promise<R>,
    ): Promise<WriteResult<R>> => {
      try {
        return {
          ok: true,
          value: await transact((transaction) => run(transaction, transaction.rights(userId())), user),
        };
      } catch (error) {
        if (error instanceof DataError) {
          return { ok: false, error: error.error };
        }

        throw error;
      }
    };

    const done = async (run: Parameters<typeof write<void>>[0]) => {
      const result = await write(run);

      return result.ok ? { ok: true, value: undefined } : result;
    };

    return {
      domain: server.domain,

      async find({ name }: AnyEntity, query: AnyQuery = {}, signal?: AbortSignal) {
        const { rights, reader: read } = reader();
        const page = await read.find(name, query);

        signal?.throwIfAborted();

        return { ...page, can: { create: rights.mayCreate(name, query.where ?? {}) } };
      },

      async get({ name }: AnyEntity, id: string, { include }: { include?: AnyInclude } = {}, signal?: AbortSignal) {
        const record = await reader().reader.get(name, id, include);

        signal?.throwIfAborted();

        return record;
      },

      async choices({ name }: AnyEntity, field: string, query: AnyChoicesQuery, signal?: AbortSignal) {
        const page = await reader().reader.choices(name, field, query);

        signal?.throwIfAborted();

        return page;
      },

      create: ({ name }: AnyEntity, values: RowValues) =>
        write(async (transaction, rights) => {
          const id = await transaction.create(name, values, rights);

          return transaction.seen(name, id, rights);
        }),

      update: ({ name }: AnyEntity, id: string, changes: RowValues, { version }: { version?: string } = {}) =>
        write(async (transaction, rights) => {
          await transaction.update(name, id, changes, rights, [], version);

          return transaction.seen(name, id, rights);
        }),

      remove: ({ name }: AnyEntity, ids: readonly string[]) =>
        done((transaction, rights) => transaction.remove(name, ids, rights)),

      move: ({ name }: AnyEntity, id: string, to: AnyPlace) =>
        done((transaction, rights) => transaction.move(name, id, to, rights)),

      run: (action: AnyAction, id: string, params?: RowValues) =>
        done((transaction, rights) => transaction.run(action, id, params, rights)),

      async upload(file: File, options?: UploadOptions) {
        const id = userId();

        if (id === undefined) {
          throw new Error('An upload notes whose it is: `defineServer({ userId })`.');
        }

        return files.upload(file, id, options);
      },

      async discard(all: readonly FileValue[]) {
        files.discard(all.map(({ id }) => id), userId() ?? '');
      },

      async fileUrl({ name }: AnyEntity, id: string, field: string) {
        const record = await reader().reader.get(name, id);
        const file = record?.[field] as FileValue | undefined;

        return file && files.url(file.id);
      },
    } as unknown as Data<M, X, A>;
  };

  return Object.freeze({
    dataFor,
    transaction: <R>(run: (tx: Records<M, X>) => Promise<R>) =>
      transact((transaction) => run(transaction.records() as unknown as Records<M, X>)),
  });
}

function seeded(server: Server, seeds: readonly Seeds[], files: FileContents): Tables {
  const transaction = new Transaction(server, Tables.of(server.domain.model), files);

  for (const { entity, records } of seeds) {
    for (const record of records) {
      transaction.seed(entity, record);
    }
  }

  for (const entity of new Set(seeds.map((each) => each.entity))) {
    transaction.checkSeed(entity);
  }

  return transaction.tables;
}
