import type { AnyEntity, AnyWhere, Condition, Engine, FieldData, Fields, RightsData } from '../api/index.js';
import { conditionOf, ownRef } from '../dsl/conditions.js';
import { isCompared } from '../engine/stored.js';
import { singleOf, targetOf } from '../reading/fields.js';
import { valueToJson } from '../reading/json.js';
import { partsOf } from '../reading/paths.js';
import { literal, quoted, sqlTypes } from './schema.js';
import type { Column, SupabaseOptions } from './tables.js';
import { columnOf, namesOf } from './tables.js';

export type { DatabaseUser, Policies, PoliciesOptions };
export { supabasePolicies };

/**
 * Who asks, as the database knows it: per value of the engine's user that a right reads, the SQL
 * that gives it for the request.
 *
 * - A text: a value the rights compare records with (`{ person: user.id }`). The SQL gives a text.
 * - With `values`: a value the rights' own code decides by (`user.isAdmin || …`); every value it
 *   may have, as the rights are asked once for each.
 */
type DatabaseUser = Readonly<
  Record<string, string | { readonly sql: string; readonly values: readonly (string | number | boolean)[] }>
>;

type PoliciesOptions = SupabaseOptions & { readonly user: DatabaseUser };

type Policies = {
  /** The policies of every table, after `supabaseSchema()`'s SQL. */
  readonly sql: string;
  /** What the database does not guard, a sentence each: there the engine alone decides. */
  readonly open: readonly string[];
};

type Right = 'read' | 'create' | 'update' | 'remove';

/** What a right cannot be said with in SQL; its message is the reason. */
class NotInSql extends Error {}

const rights = ['read', 'create', 'update', 'remove'] as const;

// A user's value in a condition, until it is written as SQL: no real value looks like it.
const tokenOf = (name: string) => `\u0000user.${name}\u0000`;

const isObject = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isRef = (value: unknown): value is { readonly ref: string; readonly path?: string } =>
  isObject(value) && typeof value['ref'] === 'string';

const isTemporal = (value: unknown) => isObject(value) && value.constructor !== Object;

/**
 * The rights of an engine as the database's policies, as far as SQL can say them: who reads,
 * creates, changes and deletes the rows of each table. So the database refuses what the engine
 * would, also to who calls it past the engine.
 *
 * A part of `supabaseUpgrade()`, which an app calls with its `user`.
 *
 * - A right is asked with a user of each combination of the `values`, and its conditions are
 *   written as SQL on the tables' columns. One that names what is no column (a computed field, a
 *   filter), or whose function fails without a real user, stays open: who is logged in may, and
 *   `open` says so.
 * - Never guarded: the rights of single fields and of actions, the rules, the handlers and the
 *   checks of several fields. What a rule writes, it writes as the user: the policies must allow it.
 */
// biome-ignore lint/suspicious/noExplicitAny: any engine, whose parts are read from it
function supabasePolicies(engine: Engine<any, any, any, any>, options: PoliciesOptions): Policies {
  const { domain, access } = engine as Engine;
  const { user } = options;
  const names = namesOf(options);
  const open: string[] = [];
  let aliases = 0;

  const entityOf = (name: string) => domain.model.entities[name] as AnyEntity;
  const rightsOf = (entity: string): RightsData => access.get(entity) ?? {};
  const alias = (letter: string) => `${letter}${aliases += 1}`;

  // The users the rights are asked with: one per combination of the values their code decides by.
  const decided = Object.entries(user).flatMap((
    [name, given],
  ) => (typeof given === 'string' ? [] : [{ name, ...given }]));
  const users = decided.reduce<readonly Readonly<Record<string, unknown>>[]>(
    (all, { name, values }) => all.flatMap((each) => values.map((value) => ({ ...each, [name]: value }))),
    [Object.fromEntries(Object.keys(user).map((name) => [name, tokenOf(name)]))],
  );

  function valueSql(type: string, value: unknown): string {
    const named = Object.keys(user).find((name) => value === tokenOf(name));

    if (named !== undefined) {
      const given = user[named];

      return `(${typeof given === 'string' ? given : given?.sql})`;
    }

    if (typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }

    if (typeof value !== 'string') {
      throw new NotInSql(`a value that is no text, number or yes and no: ${JSON.stringify(value)}`);
    }

    return `${literal(value)}::${type}`;
  }

  // A path of an entity's row as SQL, with the column it ends at.
  function operand(entity: string, row: string, path: string): { readonly sql: string; readonly column: Column } {
    if (path === 'id') {
      return {
        sql: `${row}.id`,
        column: { field: 'id', name: 'id', type: 'text', isMany: false, order: 'text' },
      };
    }

    const [name, rest] = partsOf(path);
    const fields = entityOf(entity).fields as Fields;
    const field = Object.hasOwn(fields, name) ? fields[name] : undefined;

    if (field === undefined) {
      throw new NotInSql(`"${name}" is no field of "${entity}" (a filter)`);
    }

    if (field.computed || !isCompared(field)) {
      throw new NotInSql(`"${entity}.${name}" has no column`);
    }

    const column = columnOf(name, field);
    const sql = `${row}.${quoted(column.name)}`;

    if (rest === '') {
      return { sql, column };
    }

    const target = targetOf(field);

    if (target === undefined || column.isMany) {
      throw new NotInSql(`"${entity}.${path}" does not lead through one record`);
    }

    const other = alias('r');
    const inner = operand(target, other, rest);

    return {
      sql: `(select ${inner.sql} from ${quoted(names.table(target))} ${other} where ${other}.id = ${sql})`,
      column: inner.column,
    };
  }

  const keyOf = (column: Column, sql: string) =>
    column.order === 'text'
      ? `${sql} collate ${quoted(names.collation)}`
      : column.order === 'choice'
      ? `array_position(array[${(column.values ?? []).map(literal).join(', ')}]::text[], ${sql})`
      : sql;

  // One path's condition. `own`: the row an `exists()` is asked for.
  function testSql(
    entity: string,
    row: string,
    path: string,
    given: unknown,
    own: { readonly entity: string; readonly row: string } | undefined,
  ): string {
    const { sql, column } = operand(entity, row, path);
    const type = sqlTypes[column.type];
    const field = path === 'id' ? ({ kind: 'text' } as FieldData) : singleOf(fieldOf(entity, path));

    const value = (asked: unknown): string => {
      if (isRef(asked)) {
        if (asked.ref === 'today') {
          return `(now() at time zone ${literal(domain.timeZone)})::date`;
        }

        if (asked.ref === 'own' && own !== undefined) {
          return operand(own.entity, own.row, asked.path ?? 'id').sql;
        }

        throw new NotInSql(`a value that is known only when it is asked: ${asked.ref}`);
      }

      return valueSql(type, typeof asked === 'string' ? asked : valueToJson(field, asked));
    };

    const some = (test: (x: string) => string) =>
      column.isMany ? `exists (select 1 from unnest(${sql}) u where ${test('u')})` : test(sql);
    const sure = (test: string) => `coalesce(${test}, false)`;

    if (!isObject(given) || isRef(given) || isTemporal(given)) {
      return sure(some((x) => `${x} = ${value(given)}`));
    }

    if ('empty' in given) {
      const test = column.isMany ? `coalesce(cardinality(${sql}), 0) = 0` : `${sql} is null`;

      return given['empty'] === true ? `(${test})` : `(not ${test})`;
    }

    if ('not' in given) {
      return `(not ${sure(some((x) => `${x} = ${value(given['not'])}`))})`;
    }

    if ('in' in given) {
      const all = (given['in'] as readonly unknown[]).map(value);

      return all.length === 0 ? 'false' : sure(some((x) => `${x} in (${all.join(', ')})`));
    }

    if ('contains' in given) {
      return sure(some((x) => `position(lower(${literal(String(given['contains']))}) in lower(${x}::text)) > 0`));
    }

    const limits = (['min', 'max'] as const).filter((name) => given[name] !== undefined);

    if (limits.length === 0 || limits.length !== Object.keys(given).length) {
      throw new NotInSql(`a condition of "${path}" that is none: ${JSON.stringify(given)}`);
    }

    return sure(some((x) =>
      limits
        .map((name) => `${keyOf(column, x)} ${name === 'min' ? '>=' : '<='} ${keyOf(column, value(given[name]))}`)
        .join(' and ')
    ));
  }

  function fieldOf(entity: string, path: string): FieldData {
    const [name, rest] = partsOf(path);
    const field = (entityOf(entity).fields as Fields)[name] as FieldData;

    return rest === '' ? field : fieldOf(targetOf(field) ?? '', rest);
  }

  const whereSql = (entity: string, row: string, where: AnyWhere, own?: { entity: string; row: string }) =>
    all(Object.entries(where).map(([path, given]) => testSql(entity, row, path, given, own)));

  function conditionSql(entity: string, row: string, condition: Condition): string {
    switch (condition.kind) {
      case 'where':
        return whereSql(entity, row, condition.where);

      case 'exists': {
        const other = alias('e');

        return `exists (select 1 from ${quoted(names.table(condition.entity))} ${other} where ${
          whereSql(condition.entity, other, condition.where, { entity, row })
        })`;
      }

      case 'not':
        return `(not ${conditionSql(entity, row, condition.condition)})`;

      case 'and':
        return all(condition.conditions.map((each) => conditionSql(entity, row, each)));

      case 'or':
        return any(condition.conditions.map((each) => conditionSql(entity, row, each)));
    }
  }

  // What a right's function says, for every user it may be asked with.
  function answerSql(entity: string, row: string, answer: RightsData['read']): string {
    if (answer === undefined) {
      return 'false';
    }

    const cases = users.map((each) => {
      const given = answer({ user: each, own: ownRef } as never);
      const sql = typeof given === 'boolean' ? String(given) : conditionSql(entity, row, conditionOf(given));
      const who = decided.map(({ name, sql: value }) =>
        each[name] === true
          ? `(${value})`
          : each[name] === false
          ? `(not (${value}))`
          : `(${value}) = ${valueSql('text', each[name])}`
      );

      return { sql, who };
    });
    const [first] = cases;

    return first !== undefined && cases.every(({ sql }) => sql === first.sql)
      ? first.sql
      : any(cases.map(({ sql, who }) => all([...who, sql])));
  }

  // Who may do it with a row; what changes one only with a row that may be read.
  function rightSql(entity: string, row: string, right: Right): string {
    const { as, read, write, [right]: own = right === 'read' ? undefined : write } = rightsOf(entity);

    if (own !== undefined || as === undefined) {
      const sql = answerSql(entity, row, own);

      if (right === 'read') {
        return sql;
      }

      // Where reading cannot be said, the change is still guarded by its own right.
      try {
        return all([answerSql(entity, row, read), sql]);
      } catch (error) {
        if (error instanceof NotInSql) {
          return sql;
        }

        throw error;
      }
    }

    // The rights of the record it belongs to: to read it, or to change it.
    const target = targetOf((entityOf(entity).fields as Fields)[as]) ?? '';
    const parent = alias('p');
    const mine = `${parent}.id = ${operand(entity, row, as).sql}`;
    const may = right === 'read' ? [] : [rightSql(target, parent, 'update')];

    // To read it is the parent's own policy, which the database asks for these rows.
    return `exists (select 1 from ${quoted(names.table(target))} ${parent} where ${all([mine, ...may])})`;
  }

  const policySql = (entity: string) => {
    const table = quoted(names.table(entity));

    const sqlOf = (right: Right) => {
      try {
        return rightSql(entity, table, right);
      } catch (error) {
        if (!(error instanceof NotInSql) && !(error instanceof TypeError)) {
          throw error;
        }

        open.push(`${entity}: who may ${right} it (${error.message})`);

        return 'true';
      }
    };
    const [read, create, update, remove] = rights.map(sqlOf) as [string, string, string, string];
    const policy = (name: string, rest: string) =>
      `drop policy if exists ${quoted(name)} on ${table};\ncreate policy ${quoted(name)} on ${table} ${rest};`;

    const { fields = {}, actions = {} } = rightsOf(entity);

    open.push(
      ...Object.entries(fields).flatMap(([name, { read: sees, write }]) => [
        ...(sees === undefined ? [] : [`${entity}.${name}: who may see it`]),
        ...(write === undefined ? [] : [`${entity}.${name}: who may change it`]),
      ]),
      ...Object.keys(actions).map((name) => `${entity}: who may run "${name}"`),
    );

    return [
      `-- ${entity}`,
      `drop policy if exists "the logged in" on ${table};`,
      policy('read', `for select to authenticated using (${read})`),
      policy('create', `for insert to authenticated with check (${create})`),
      policy('update', `for update to authenticated using (${update}) with check (${update})`),
      policy('remove', `for delete to authenticated using (${remove})`),
    ].join('\n');
  };

  const sql = Object.keys(domain.model.entities).map(policySql).join('\n\n');

  return { sql: `${sql}\n`, open };
}

function all(parts: readonly string[]): string {
  const needed = parts.filter((each) => each !== 'true');

  return needed.includes('false')
    ? 'false'
    : needed.length === 0
    ? 'true'
    : needed.length === 1
    ? String(needed[0])
    : `(${needed.join(' and ')})`;
}

function any(parts: readonly string[]): string {
  const possible = parts.filter((each) => each !== 'false');

  return possible.includes('true')
    ? 'true'
    : possible.length === 0
    ? 'false'
    : possible.length === 1
    ? String(possible[0])
    : `(${possible.join(' or ')})`;
}
