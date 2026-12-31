import type {
  AnyAction,
  AnyEntity,
  Data,
  Engine,
  EntityMap,
  FileStore,
  FileValue,
  FilterDefinition,
  Records,
  Seeds,
  Store,
  UploadOptions,
  WriteResult,
} from '../api/index.js';
import { DataError } from './data-error.js';
import { Evaluator } from './evaluate.js';
import type { AnyChoicesQuery, AnyInclude, AnyQuery } from './reader.js';
import { Reader } from './reader.js';
import { UserRights } from './rights.js';
import type { RowValues } from './rows.js';
import { Rows } from './rows.js';
import type { AnyPlace } from './transaction.js';
import { Transaction } from './transaction.js';

export type { Backend };
export { backendOf, connect };

type Backend<M extends EntityMap, X extends FilterDefinition, A extends string, U> = {
  /** The records as a user sees and changes them. Not for a rule: it has its `tx`. */
  dataFor(user: U): Data<M, X, A>;
  /** A change by the engine's own code (a job of the night): all of it is saved, or nothing. */
  transaction<R>(run: (tx: Records<M, X>) => Promise<R>): Promise<R>;
};

type Places = {
  /** Where the records are kept. */
  readonly store: Store;
  /** Where the contents of files are kept. */
  readonly files: FileStore;
};

/**
 * Runs an engine on a store: the rights, the rules, the checks and the computed values are worked
 * out here, the store only keeps the records.
 *
 * ```ts
 * const backend = connect(engine, { store: memoryStore(domain.model), files: memoryFiles() });
 * const data = backend.dataFor(user);
 * ```
 */
function connect<M extends EntityMap, X extends FilterDefinition, A extends string, U>(
  engine: Engine<M, X, A, U>,
  places: Places,
): Backend<M, X, A, U> {
  return backendOf(engine, places, []);
}

/** A backend whose store starts with first records: they are there before anything else is done. */
function backendOf<M extends EntityMap, X extends FilterDefinition, A extends string, U>(
  given: Engine<M, X, A, U>,
  { store, files }: Places,
  seeds: readonly Seeds[],
): Backend<M, X, A, U> {
  const engine = given as unknown as Engine;
  const { model } = engine.domain;

  const changed = async <R>(run: (transaction: Transaction) => Promise<R>, user?: U): Promise<R> => {
    const done = await store.transaction(async (rows) => {
      const transaction = new Transaction(engine, new Rows(model, rows), files, user);

      try {
        const value = await run(transaction);

        transaction.check();

        return { value, kept: [...transaction.keptFiles], dropped: [...transaction.droppedFiles] };
      } finally {
        transaction.end();
      }
    });

    // Once the records are saved.
    await files.keep(done.kept);
    await files.remove(done.dropped);

    return done.value;
  };

  const ready = seeds.length === 0 ? Promise.resolve() : changed(async (transaction) => {
    for (const { entity, records } of seeds) {
      for (const record of records) {
        await transaction.seed(entity, record);
      }
    }

    for (const entity of new Set(seeds.map((each) => each.entity))) {
      await transaction.checkSeed(entity);
    }
  });

  // Wrong first records are told by whatever is asked first.
  ready.catch(() => {});

  const transact = async <R>(run: (transaction: Transaction) => Promise<R>, user?: U): Promise<R> => {
    await ready;

    return changed(run, user);
  };

  const dataFor = (user: U) => {
    const userId = () => given.userId?.(user);

    // On the records as they are at one moment.
    const read = async <R>(
      run: (reader: Reader, rights: UserRights) => Promise<R>,
      signal?: AbortSignal,
    ): Promise<R> => {
      await ready;

      const result = await store.read((rows) => {
        const evaluator = new Evaluator(engine.domain, new Rows(model, rows));
        const rights = new UserRights(engine, user, evaluator, userId());

        return run(new Reader(engine, evaluator, rights), rights);
      });

      signal?.throwIfAborted();

      return result;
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
      domain: engine.domain,

      find: ({ name }: AnyEntity, query: AnyQuery = {}, signal?: AbortSignal) =>
        read(async (reader, rights) => {
          const page = await reader.find(name, query);
          const where = query.where ?? {};
          const actions = Object.values(engine.domain.actions[name] ?? {}).filter(({ on }) => on === 'entity');
          const can: Record<string, boolean> = {};

          for (const each of actions) {
            can[each.name] = await rights.mayRunOn(name, each.name, where);
          }

          return { ...page, can: { ...can, create: await rights.mayCreateLike(name, where) } };
        }, signal),

      get: ({ name }: AnyEntity, id: string, { include }: { include?: AnyInclude } = {}, signal?: AbortSignal) =>
        read((reader) => reader.get(name, id, include), signal),

      choices: ({ name }: AnyEntity, field: string, query: AnyChoicesQuery, signal?: AbortSignal) =>
        read((reader) => reader.choices(name, field, query), signal),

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

      run: (action: AnyAction, ...args: readonly unknown[]) =>
        write((transaction, rights) => transaction.run(action, args, rights)),

      async upload(file: File, options?: UploadOptions) {
        const id = userId();

        if (id === undefined) {
          throw new Error('An upload notes whose it is: `defineEngine({ userId })`.');
        }

        return files.stage(file, id, options);
      },

      async discard(all: readonly FileValue[]) {
        const own: string[] = [];

        for (const { id } of all) {
          if ((await files.staged(id, userId() ?? '')) !== undefined) {
            own.push(id);
          }
        }

        await files.remove(own);
      },

      async fileUrl({ name }: AnyEntity, id: string, field: string) {
        const record = await read((reader) => reader.get(name, id));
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
