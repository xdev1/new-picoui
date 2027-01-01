import type {
  Fields,
  Model,
  PostgresPool,
  PostgresStoreOptions,
  Store,
  StoreAnswer,
  StoredRow,
  StoreQuery,
  StoreReader,
} from '../api/index.js';
import { storedFieldsOf } from '../engine/rows.js';
import { storedModelOf } from '../engine/system.js';
import { ownOf } from '../reading/own.js';
import { keysOf, storable } from './keys.js';
import type { Ask } from './session.js';
import { inTransaction } from './session.js';
import { statementOf } from './statement.js';
import { inSchema, TENANT_SETTING } from './tables.js';
import { inTurn } from './turns.js';

export { postgresStore };

/**
 * One tenant's records in a PostgreSQL database that the tenants share, in the tables that
 * `upgradePostgres()` makes.
 *
 * ```ts
 * const pool = new Pool({ connectionString });
 *
 * const backend = connect(engine, {
 *   store: postgresStore(pool, domain.model, { tenant: 'acme' }),
 *   files,
 *   timeZone: 'Europe/Berlin',
 * });
 * ```
 *
 * Each statement names the tenant, and the tables' policies hold it back from any other one's rows.
 * A superuser and a role with `BYPASSRLS` pass the policies: the pool's user is neither.
 *
 * A tenant's transactions run one after the other, also those of several servers; they wait for no
 * other tenant's, and a read waits for none.
 *
 * The store checks no membership: who asks is this tenant's user is the app's to know.
 */
function postgresStore(pool: PostgresPool, model: Model, { tenant, schema = 'public' }: PostgresStoreOptions): Store {
  // The setting of a transaction that named no tenant is an empty text: it is never one.
  if (typeof tenant !== 'string' || tenant === '' || tenant !== storable(tenant)) {
    throw new RangeError('A tenant is a text that is not empty.');
  }

  const turn = `domain-spec ${JSON.stringify([schema, tenant])}`;
  const stored = storedModelOf(model);
  const fields = new Map<string, Fields>(
    Object.values(stored.entities).map((entity) => [entity.name, storedFieldsOf(entity)]),
  );

  const tableOf = (entity: string) => {
    if (ownOf(stored.entities, entity) === undefined) {
      throw new Error(`The entity "${entity}" is not in the model.`);
    }

    return inSchema(schema, entity);
  };

  const readerOf = (ask: Ask): StoreReader => ({
    async rows(query: StoreQuery): Promise<StoreAnswer> {
      const { text, values, answer } = statementOf(stored, schema, tenant, query);
      const found = answer(await ask(text, values));
      const { entity, where, page, total } = query;

      // The number of all is beside each row, so a page past the last one does not have it.
      if (total !== true || page === undefined || found.rows.length > 0) {
        return found;
      }

      const first = statementOf(stored, schema, tenant, {
        entity,
        ...(where === undefined ? {} : { where }),
        page: { offset: 0, limit: 1 },
        total,
      });

      return { ...found, total: first.answer(await ask(first.text, first.values)).total ?? 0 };
    },
  });

  const started = <R>(mode: string, run: (ask: Ask) => Promise<R>) =>
    inTransaction(pool, mode, async (ask) => {
      // Until the transaction's end only: the connection is another tenant's next.
      await ask('select set_config($1, $2, true)', [TENANT_SETTING, tenant]);

      return run(ask);
    });

  return Object.freeze({
    read: <R>(run: (reader: StoreReader) => Promise<R>) =>
      started('isolation level repeatable read, read only', (ask) => run(readerOf(ask))),

    transaction: <R>(run: Parameters<Store['transaction']>[0]) =>
      inTurn(pool, turn, () =>
        // Each statement reads what is saved by then: with the lock, that of the tenant's last one.
        // The database's own `serializable` would take tenants for each other's conflicts, as it
        // notes what was read by the page or the table.
        started('isolation level read committed', async (ask) => {
          await ask('select pg_advisory_xact_lock(hashtextextended($1, 0))', [turn]);

          return await run({
            ...readerOf(ask),

            async put(entity, rows) {
              const table = tableOf(entity);

              if (rows.length > 0) {
                await ask(
                  `insert into ${table} (tenant_id, id, version, position, "values", keys) `
                    + 'select $1, new.id, new.version, new.position, new."values", new.keys from jsonb_to_recordset($2::jsonb) '
                    + 'as new (id text, version text, position double precision, "values" jsonb, keys jsonb) '
                    + 'on conflict (tenant_id, id) do update set version = excluded.version, '
                    + 'position = excluded.position, "values" = excluded."values", keys = excluded.keys',
                  [tenant, jsonOf(rows, fields.get(entity) ?? {})],
                );
              }
            },

            async delete(entity, ids) {
              const table = tableOf(entity);

              if (ids.length > 0) {
                await ask(`delete from ${table} where tenant_id = $1 and id = any ($2::text[])`, [
                  tenant,
                  ids.map(storable),
                ]);
              }
            },
          }) as R;
        })),
  });
}

const jsonOf = (rows: readonly StoredRow[], fields: Fields): string =>
  JSON.stringify(
    rows.map(({ id, version, position, values }) => ({ id, version, position, values, keys: keysOf(fields, values) })),
    (_, value: unknown) => (typeof value === 'string' ? storable(value) : value),
  );
