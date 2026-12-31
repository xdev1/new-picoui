import type { Engine, FieldData, InstalledDomain, UpgradeStep } from '../api/index.js';
import { isCompared } from '../engine/stored.js';
import { changesOf } from '../engine/upgrade.js';
import { domainToJson } from '../wire/domain-json.js';
import { constraintsSql } from './constraints.js';
import type { DatabaseUser } from './policies.js';
import { supabasePolicies } from './policies.js';
import type { SchemaOptions } from './schema.js';
import { columnTypeSql, filesSql, functionsSql, literal, quoted, tableSql } from './schema.js';
import { columnOf, namesOf } from './tables.js';

export type { Upgrade, UpgradeOptions };
export { supabaseUpgrade };

type UpgradeOptions = SchemaOptions & {
  /**
   * Who asks, as the database knows it: with it, the engine's rights are the tables' policies.
   * Without it, who is logged in reads and changes every row, and the engine alone decides.
   */
  readonly user?: DatabaseUser;
  /**
   * What the database has: the one row of the table `<prefix>_installed`, its column `domain`.
   * Left out for a database that has nothing yet.
   */
  readonly installed?: InstalledDomain;
  /** What cannot be worked out: `rename()` and `drop()` of `domain-spec/engine`. */
  readonly steps?: readonly UpgradeStep[];
};

type Upgrade = {
  /**
   * What brings the database to the engine's domain, to run as its owner in one transaction (a
   * migration file is one). Empty while something is refused.
   */
  readonly sql: string;
  /** What cannot be done, a sentence each, until a step says how. */
  readonly refused: readonly string[];
  /** What the database does not guard, a sentence each: there the engine alone decides. */
  readonly open: readonly string[];
};

type Json = Readonly<Record<string, unknown>>;

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// An installed entity's fields, as the JSON has them: read like the domain's own.
const fieldsOf = (installed: InstalledDomain, entity: string): Readonly<Record<string, FieldData>> => {
  const entities = isObject(installed) && isObject(installed['entities']) ? installed['entities'] : {};
  const found = entities[entity];

  return (isObject(found) && isObject(found['fields']) ? found['fields'] : {}) as Readonly<Record<string, FieldData>>;
};

/**
 * The SQL that installs an engine's domain in a database, or brings what is installed there to it:
 * the tables, the functions the store calls, the files' table and bucket, and the engine's rights
 * as policies. The database keeps the domain it has (`<prefix>_installed`), which the next upgrade
 * starts from.
 *
 * ```ts
 * const { sql, refused, open } = supabaseUpgrade(engine, {
 *   bucket: 'documents',
 *   user: {
 *     id: '(select id from person where account = auth.uid())',
 *     isAdmin: { sql: `coalesce((auth.jwt() -> 'app_metadata' ->> 'admin')::boolean, false)`, values: [true, false] },
 *   },
 *   installed, // select domain from _installed
 *   steps: [rename('meeting.topic', 'title'), drop('meeting.room')],
 * });
 * ```
 *
 * - Worked out: a new entity's table, a new field's column, a field that has a column now or no
 *   longer (its values are moved), the functions, the policies.
 * - By a step: a renamed or removed entity or field. Refused: a field of another form.
 * - The SQL fails, and changes nothing, where the database has another domain than `installed`.
 * - A right is a policy as far as SQL can say it (`open` has the rest): it is asked with a user of
 *   each combination of the `values`, and its conditions are written on the tables' columns. Never
 *   guarded: the rights of single fields and of actions, the rules, the handlers and the checks.
 *   What a rule writes, it writes as the user: the policies must allow it.
 */
// biome-ignore lint/suspicious/noExplicitAny: any engine, whose parts are read from it
function supabaseUpgrade(engine: Engine<any, any, any, any>, options: UpgradeOptions = {}): Upgrade {
  const { domain } = engine as Engine;
  const { model } = domain;
  const { user, installed, steps } = options;
  const names = namesOf(options);
  const { changes, refused } = changesOf(installed, model, steps);
  const policies = user === undefined
    ? { sql: '', open: ['Every table: who is logged in reads and changes all of its rows (no `user` is given).'] }
    : supabasePolicies(engine, { ...options, user });

  if (refused.length > 0) {
    return { sql: '', refused, open: policies.open };
  }

  const state = quoted(names.installed);
  const expected = installed === undefined ? 'null' : `${literal(JSON.stringify(installed))}::jsonb`;
  const table = (entity: string) => quoted(names.table(entity));
  const columnOfField = (name: string, field: FieldData) => (isCompared(field) ? columnOf(name, field) : undefined);
  // Only a relation's column has an index, with the table's and the column's names in its own.
  const indexDrop = (entity: string, name: string, field: FieldData) =>
    field.kind === 'belongsTo'
      ? [`drop index if exists ${quoted(`${names.table(entity)}_${columnOf(name, field).name}`)};`]
      : [];

  // The names the installed entities have now, and the fields that stay, by their installed names.
  const renamedEntities = new Map(
    changes.flatMap((each) => (each.kind === 'renameEntity' ? [[each.to, each.from]] : [])),
  );
  const renamedFields = new Map(
    changes.flatMap((each) => (each.kind === 'renameField' ? [[`${each.entity}.${each.from}`, each.to]] : [])),
  );
  const isNew = new Set(changes.flatMap((each) => (each.kind === 'addEntity' ? [each.entity] : [])));

  const entitySql = changes.flatMap((change) => {
    switch (change.kind) {
      case 'renameEntity':
        return [
          // Made again, under the table's new name.
          ...Object.entries(fieldsOf(installed, change.from)).flatMap(([name, field]) =>
            indexDrop(change.from, name, field)
          ),
          `alter table ${table(change.from)} rename to ${table(change.to)};`,
        ];

      case 'dropEntity':
        return [`drop table if exists ${table(change.entity)} cascade;`];

      case 'dropField': {
        const column = columnOfField(change.field, change.installed as FieldData);

        return [
          column === undefined
            ? `update ${table(change.entity)} set _rest = _rest - ${literal(change.field)}`
              + ` where _rest ? ${literal(change.field)};`
            : `alter table ${table(change.entity)} drop column if exists ${quoted(column.name)};`,
        ];
      }

      default:
        return [];
    }
  });

  // A field that stays: under another name, or with a column of its own now, or without one.
  const fieldSql = Object.keys(model.entities).filter((entity) => !isNew.has(entity)).flatMap((entity) => {
    const fields = model.entities[entity]?.fields as Readonly<Record<string, FieldData>>;
    const target = table(entity);

    return Object.entries(fieldsOf(installed, renamedEntities.get(entity) ?? entity)).flatMap(([name, was]) => {
      const to = renamedFields.get(`${entity}.${name}`) ?? name;
      const is = fields[to];

      if (is === undefined || was.computed || is.computed) {
        return [];
      }

      const [before, after] = [columnOfField(name, was), columnOfField(to, is)];
      const [key, newKey] = [literal(name), literal(to)];

      if (before !== undefined && after !== undefined) {
        return before.name === after.name ? [] : [
          ...indexDrop(entity, name, was),
          `alter table ${target} rename column ${quoted(before.name)} to ${quoted(after.name)};`,
        ];
      }

      if (before !== undefined) {
        return [
          `update ${target} set _rest = _rest || jsonb_build_object(${newKey}, to_jsonb(${quoted(before.name)}))`
          + ` where ${quoted(before.name)} is not null;`,
          `alter table ${target} drop column ${quoted(before.name)};`,
        ];
      }

      if (after !== undefined) {
        return [
          `alter table ${target} add column if not exists ${quoted(after.name)} ${columnTypeSql(after)};`,
          `update ${target} set ${quoted(after.name)} = (_rest ->> ${key})::${columnTypeSql(after)},`
          + ` _rest = _rest - ${key} where _rest ? ${key};`,
        ];
      }

      return name === to ? [] : [
        `update ${target} set _rest = (_rest - ${key}) || jsonb_build_object(${newKey}, _rest -> ${key})`
        + ` where _rest ? ${key};`,
      ];
    });
  });

  const sql = [
    [
      '-- The domain the database has. Only its owner reads it.',
      `create table if not exists ${state} (`,
      '  id boolean primary key default true check (id),',
      '  domain jsonb not null',
      ');',
      `alter table ${state} enable row level security;`,
      `revoke all on ${state} from anon, authenticated;`,
      'do $upgrade$',
      'begin',
      `  if (select domain from ${state}) is distinct from ${expected} then`,
      '    raise exception \'The database has another domain than the one this upgrade starts from.\';',
      '  end if;',
      'end',
      '$upgrade$;',
    ].join('\n'),
    functionsSql(options),
    ...(entitySql.length + fieldSql.length === 0 ? [] : [['-- What changed.', ...entitySql, ...fieldSql].join('\n')]),
    ...Object.keys(model.entities).map((entity) => tableSql(model, entity, options)),
    ...Object.keys(model.entities).map((entity) => constraintsSql(model, entity, options)),
    filesSql(options),
    ...(policies.sql === '' ? [] : [policies.sql.trimEnd()]),
    `insert into ${state} (id, domain) values (true, ${literal(JSON.stringify(domainToJson(domain)))}::jsonb)\n`
    + '  on conflict (id) do update set domain = excluded.domain;',
    'notify pgrst, \'reload schema\';',
  ].join('\n\n');

  return { sql: `${sql}\n`, refused, open: policies.open };
}
