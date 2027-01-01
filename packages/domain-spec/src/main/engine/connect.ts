import type {
  AnyAction,
  AnyEntity,
  AnyInclude,
  AnyQuery,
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
import { checkQuery } from '../reading/check-condition.js';
import { ownOf } from '../reading/own.js';
import { DataError } from './data-error.js';
import { ListRights } from './list-rights.js';
import type { Moment } from './plan.js';
import type { AnyChoicesQuery } from './reader.js';
import { Reader } from './reader.js';
import { UserRights } from './rights.js';
import type { RowValues } from './rows.js';
import { Rows } from './rows.js';
import { StoreConflict } from './store-conflict.js';
import { storedModelOf } from './system.js';
import type { AnyPlace } from './transaction.js';
import { Transaction } from './transaction.js';
import { Uploads } from './uploads.js';

export type { Backend, Times };
export { backendOf, connect };

type Backend<M extends EntityMap, X extends FilterDefinition, A extends string, U> = {
  /** The records as a user sees and changes them. Not for a rule: it has its `tx`. */
  dataFor(user: U): Data<M, X, A>;
  /**
   * A change by the engine's own code (a job of the night): all of it is saved, or nothing. `run`
   * may be called more than once, where another change came between; it changes nothing but
   * through `tx`.
   */
  transaction<R>(run: (tx: Records<M, X>) => Promise<R>): Promise<R>;
  /**
   * Clears what is left of files that no record has: those a record gave up whose contents could
   * not be removed then, and uploads that were in no record for `stagedFor` (a day by default).
   * Gives their number. For the app's server to call now and then.
   */
  sweep(options?: { readonly stagedFor?: Temporal.Duration }): Promise<number>;
};

// How often a change is tried where others come between.
const TRANSACTION_TRIES = 3;

type Places = {
  /** Where the records are kept. */
  readonly store: Store;
  /** Where the contents of files are kept. */
  readonly files: FileStore;
};

type Times = {
  /** The business's: `today` is its day, for everybody. */
  readonly timeZone: string;
  /** What time it is: the computer's clock by default; a test gives its own. */
  readonly clock?: () => Temporal.Instant;
};

/**
 * Runs an engine on a store: the rights, the rules, the checks and the computed values are worked
 * out here, the store only keeps the records.
 *
 * ```ts
 * const backend = connect(engine, {
 *   store: memoryStore(domain.model),
 *   files: memoryFiles(),
 *   timeZone: 'Europe/Berlin',
 * });
 * const data = backend.dataFor(user);
 * ```
 */
function connect<M extends EntityMap, X extends FilterDefinition, A extends string, U>(
  engine: Engine<M, X, A, U>,
  options: Places & Times,
): Backend<M, X, A, U> {
  return backendOf(engine, options, []);
}

/** A backend whose store starts with first records: they are there before anything else is done. */
function backendOf<M extends EntityMap, X extends FilterDefinition, A extends string, U>(
  given: Engine<M, X, A, U>,
  { store, files, timeZone, clock = Temporal.Now.instant }: Places & Times,
  seeds: readonly Seeds[],
): Backend<M, X, A, U> {
  const engine = given as unknown as Engine;
  const model = storedModelOf(engine.domain.model);

  // An unknown time zone throws here, not at the first use.
  Temporal.Instant.fromEpochMilliseconds(0).toZonedDateTimeISO(timeZone);

  let last = 0;

  // Each after the one before, also of the same moment.
  const nextPlace = ({ now }: Moment) => {
    last = Math.max(last + 1, Number(now.epochNanoseconds / 1000n));

    return last;
  };

  // Asked once for each request and each try of a change: its day stays the same throughout.
  const momentOf = (): Moment => {
    const now = clock();

    return { now, today: now.toZonedDateTimeISO(timeZone).toPlainDate(), timeZone };
  };

  const tried = async <R>(run: () => Promise<R>, tries = TRANSACTION_TRIES): Promise<R> => {
    try {
      return await run();
    } catch (error) {
      if (tries > 1 && error instanceof StoreConflict) {
        return tried(run, tries - 1);
      }

      throw error;
    }
  };

  const changed = async <R>(run: (transaction: Transaction) => Promise<R>, user?: U): Promise<R> => {
    const done = await tried(() =>
      store.transaction(async (rows) => {
        const moment = momentOf();
        const transaction = new Transaction(engine, {
          rows: new Rows(model, rows),
          moment,
          nextPlace: () => nextPlace(moment),
          user,
        });

        try {
          const value = await run(transaction);

          transaction.check();

          return { value, dropped: [...transaction.uploads.dropped] };
        } finally {
          transaction.end();
        }
      })
    );

    if (done.dropped.length > 0) {
      // The records are saved: what goes wrong now is no matter of theirs, and left to `sweep()`.
      await clear(done.dropped).catch(() => {});
    }

    return done.value;
  };

  // The contents first: a row is there as long as something of its file may be.
  const clear = async (ids: readonly string[]): Promise<void> => {
    await files.remove(ids);
    await tried(() => store.transaction((rows) => new Uploads(new Rows(model, rows)).forget(ids)));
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
      run: (reader: Reader) => Promise<R>,
      signal?: AbortSignal,
    ): Promise<R> => {
      await ready;

      const result = await store.read((rows) =>
        run(new Reader(engine, new Rows(model, rows), momentOf(), new UserRights(engine, user, userId())))
      );

      signal?.throwIfAborted();

      return result;
    };

    const write = async <R>(
      run: (transaction: Transaction, reader: Reader) => Promise<R>,
    ): Promise<WriteResult<R>> => {
      try {
        return {
          ok: true,
          value: await transact((transaction) => run(transaction, transaction.readerOf(userId())), user),
        };
      } catch (error) {
        if (error instanceof DataError) {
          return { ok: false, error: error.error };
        }

        if (error instanceof StoreConflict) {
          return { ok: false, error: { kind: 'conflict' } };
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

      async about(signal?: AbortSignal) {
        signal?.throwIfAborted();

        return { timeZone, today: momentOf().today };
      },

      find: ({ name }: AnyEntity, query: AnyQuery = {}, signal?: AbortSignal) =>
        read(async (reader) => {
          const rights = new ListRights(engine, reader);
          const page = await reader.find(name, query);
          const { where } = checkQuery(engine.domain, name, query);
          const actions = Object.values(ownOf(engine.domain.actions, name) ?? {}).filter(({ on }) => on === 'entity');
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
        write(async (transaction, reader) => {
          const id = await transaction.create(name, values, reader);

          return reader.changed(name, id);
        }),

      update: ({ name }: AnyEntity, id: string, changes: RowValues, { version }: { version?: string } = {}) =>
        write(async (transaction, reader) => {
          await transaction.update(name, id, changes, reader, [], version);

          return reader.changed(name, id);
        }),

      remove: ({ name }: AnyEntity, ids: readonly string[]) =>
        done((transaction, reader) => transaction.remove(name, ids, reader)),

      move: ({ name }: AnyEntity, id: string, to: AnyPlace) =>
        done((transaction, reader) => transaction.move(name, id, to, reader)),

      run: (action: AnyAction, ...args: readonly unknown[]) =>
        write((transaction, reader) => transaction.run(action, args, reader)),

      async upload(file: File, options?: UploadOptions) {
        const user = userId();

        if (user === undefined) {
          throw new Error('An upload notes whose it is: `defineEngine({ userId })`.');
        }

        const id = crypto.randomUUID();
        const value = await transact((transaction) => transaction.upload(id, file, user));

        try {
          await files.put(id, file, options);
        } catch (error) {
          await transact(({ uploads }) => uploads.drop([id])).catch(() => {});

          throw error;
        }

        return value;
      },

      async discard(all: readonly FileValue[]) {
        await transact(async ({ uploads }) => {
          for (const { id } of all) {
            if ((await uploads.staged(id, { userId: userId() })) !== undefined) {
              await uploads.drop([id]);
            }
          }
        });
      },

      async fileUrl({ name }: AnyEntity, id: string, path: string) {
        const file = await read((reader) => reader.file(name, id, path));

        return file && files.url(file.id);
      },
    } as unknown as Data<M, X, A>;
  };

  return Object.freeze({
    dataFor,
    transaction: <R>(run: (tx: Records<M, X>) => Promise<R>) =>
      transact((transaction) => run(transaction.records() as unknown as Records<M, X>)),

    async sweep({ stagedFor = Temporal.Duration.from({ hours: 24 }) } = {}) {
      await ready;

      const before = momentOf().now.toZonedDateTimeISO(timeZone).subtract(stagedFor).toInstant();
      // Those of now, in a transaction: a save at the same time takes a staged file, or it finds
      // none.
      const left = await tried(() =>
        store.transaction(async (rows) => {
          const uploads = new Uploads(new Rows(model, rows));

          await uploads.dropStaged(before);

          return uploads.leftOver();
        })
      );

      if (left.length > 0) {
        await clear(left);
      }

      return left.length;
    },
  });
}
