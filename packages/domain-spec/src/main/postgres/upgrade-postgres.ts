import type { AnyEntity, DomainChange, DomainData, InstalledDomain } from '../api/index.js';
import { storedModelOf } from '../engine/system.js';
import { changesOf } from '../engine/upgrade.js';
import { domainToJson } from '../wire/domain-json.js';
import type { PostgresPool, PostgresUpgradeOptions } from './api.js';
import type { Ask } from './session.js';
import { inTransaction } from './session.js';
import {
  INSTALLED,
  inSchema,
  isRelation,
  quoted,
  referenceColumn,
  referencesOf,
  TENANT_SETTING,
  TEXT_ORDER,
  textAt,
} from './tables.js';

export { upgradePostgres };

/**
 * Brings a database to the domain as it is: makes its tables where there are none, and changes
 * those of the domain that is installed, for all tenants at once. It changes all of it or nothing,
 * and nothing where the database has the domain already: an app may call it at each start.
 *
 * ```ts
 * await upgradePostgres(pool, domain, {
 *   steps: [rename('meeting.topic', 'title'), drop('meeting.room')],
 * });
 * ```
 *
 * It throws what it refuses: an entity or a field that is gone without a step, a field whose values
 * are kept in another form. The pool's user owns the tables.
 */
async function upgradePostgres(
  pool: PostgresPool,
  domain: DomainData,
  { schema = 'public', steps = [], locale = 'en' }: PostgresUpgradeOptions = {},
): Promise<void> {
  const collation = collationOf(locale);
  const now = JSON.stringify({ domain: domainToJson(domain), collation });
  const installed = inSchema(schema, INSTALLED);

  await inTransaction(pool, '', async (ask) => {
    // Of several servers that start at once, one after the other.
    await ask('select pg_advisory_xact_lock(hashtextextended($1, 0))', [`domain-spec ${schema}`]);

    if ((await ask('select from pg_namespace where nspname = $1', [schema])).length === 0) {
      await ask(`create schema ${quoted(schema)}`);
    }

    // `json` keeps the text as it is, `jsonb` another order of its names.
    await ask(`create table if not exists ${installed} (state json not null)`);

    const [row] = await ask(`select state::text as state from ${installed}`) as readonly { readonly state: string }[];

    if (row?.state === now) {
      return;
    }

    const before = row === undefined
      ? undefined
      : JSON.parse(row.state) as { readonly domain: InstalledDomain; readonly collation: string };
    const { changes, refused } = changesOf(before?.domain, domain.model, steps);

    if (refused.length > 0) {
      throw new Error(`The database cannot be brought to the domain. ${refused.join(' ')}`);
    }

    if (before?.collation !== collation) {
      const order = inSchema(schema, TEXT_ORDER);

      await ask(`drop collation if exists ${order}`);
      await ask(`create collation ${order} (provider = icu, locale = '${collation}', deterministic = false)`);
    }

    await applyChanges(ask, schema, changes, before?.domain);

    for (const entity of Object.values(storedModelOf(domain.model).entities)) {
      await makeTable(ask, schema, entity);
    }

    await ask(`delete from ${installed}`);
    await ask(`insert into ${installed} (state) values ($1)`, [now]);
  });
}

// Without case and accents, digits by their number: `textRules()` in the words of ICU.
function collationOf(locale: string): string {
  const { baseName, collation } = new Intl.Locale(locale);

  return `${baseName}-u-${collation === undefined ? '' : `co-${collation}-`}kn-true-ks-level1`;
}

async function applyChanges(
  ask: Ask,
  schema: string,
  changes: readonly DomainChange[],
  installed: InstalledDomain,
): Promise<void> {
  const tableOf = (entity: string) => inSchema(schema, entity);

  const dropColumn = (entity: string, field: string) =>
    ask(`alter table ${tableOf(entity)} drop column if exists ${quoted(referenceColumn(field))}`);

  // The rows of every tenant: the tables' owner passes a policy that is not forced on them.
  const changeRows = async (entity: string, text: string, values: unknown[]) => {
    await ask(`alter table ${tableOf(entity)} no force row level security`);
    await ask(`update ${tableOf(entity)} set ${text}`, values);
  };

  for (const change of changes) {
    switch (change.kind) {
      case 'renameEntity':
        // The columns of its relations and their indexes have names of the table's: made anew.
        for (const [name, field] of Object.entries(installed?.entities[change.from]?.fields ?? {})) {
          if (isRelation(field)) {
            await dropColumn(change.from, name);
          }
        }

        await ask(`alter table ${tableOf(change.from)} rename to ${quoted(change.to)}`);
        break;

      case 'dropEntity':
        await ask(`drop table ${tableOf(change.entity)}`);
        break;

      case 'renameField': {
        const { entity, from, to } = change;
        const renamed = (column: string) =>
          `${column} = case when ${column} ? $1 then (${column} - $1) || jsonb_build_object($2::text, ${column} -> $1) `
          + `else ${column} end`;

        await dropColumn(entity, from);
        await changeRows(entity, `${renamed('"values"')}, ${renamed('keys')}`, [from, to]);
        break;
      }

      case 'dropField':
        await dropColumn(change.entity, change.field);
        await changeRows(change.entity, '"values" = "values" - $1, keys = keys - $1', [change.field]);
        break;

      // Their tables and columns are made with all others.
      case 'addEntity':
      case 'addField':
        break;
    }
  }
}

/** An entity's table with its columns, indexes and policy, whatever of it is there already. */
async function makeTable(ask: Ask, schema: string, entity: AnyEntity): Promise<void> {
  const table = inSchema(schema, entity.name);
  // The tenant a transaction has named; `null` or an empty text without one, so no row.
  const isTenant = `tenant_id = current_setting('${TENANT_SETTING}', true)`;

  await ask(`create table if not exists ${table} (
    tenant_id text collate "C" not null check (tenant_id <> ''),
    id text collate "C" not null,
    version text not null,
    position double precision not null,
    "values" jsonb not null,
    keys jsonb not null,
    primary key (tenant_id, id)
  )`);

  for (const name of referencesOf(entity)) {
    const column = quoted(referenceColumn(name));

    await ask(
      `alter table ${table} add column if not exists ${column} text collate "C" `
        + `generated always as (${textAt('"values"', [name])}) stored`,
    );
    await ask(
      `create index if not exists ${quoted(`${entity.name}_${referenceColumn(name)}`)} on ${table} `
        + `(tenant_id, ${column})`,
    );
  }

  await ask(`alter table ${table} enable row level security`);
  // Also for the tables' owner.
  await ask(`alter table ${table} force row level security`);
  await ask(`drop policy if exists tenant on ${table}`);
  await ask(`create policy tenant on ${table} using (${isTenant}) with check (${isTenant})`);
}
