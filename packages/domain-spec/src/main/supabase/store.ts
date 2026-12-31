import type { SupabaseClient } from '@supabase/supabase-js';

import type {
  AnyEntity,
  Model,
  Store,
  StoredCondition,
  StoredQuery,
  StoredRow,
  StoreReader,
  StoreTransaction,
} from '../api/index.js';
import { DataError } from '../engine/data-error.js';
import { matches, sorted, storedFieldsOf } from '../engine/stored.js';
import { targetOf } from '../reading/fields.js';
import { CONFLICT_CODE, FORBIDDEN_CODE } from './schema.js';
import type { Column, SupabaseOptions, Table } from './tables.js';
import { namesOf, recordOf, rowOfRecord, tableOf } from './tables.js';

export { supabaseStore };

type Json = Readonly<Record<string, unknown>>;

// Any client, whatever the types of its database: the store calls its own functions only.
// biome-ignore lint/suspicious/noExplicitAny: a client's type arguments are the app's
type Client = SupabaseClient<any, any, any>;

const idColumn: Column = { field: 'id', name: 'id', type: 'text', isMany: false, order: 'text' };

function columnNamed(table: Table, field: string): Column {
  const column = field === 'id' ? idColumn : table.columns.find((each) => each.field === field);

  if (column === undefined) {
    throw new Error(`"${field}" is no field the database is asked by.`);
  }

  return column;
}

const isLimits = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// One field's condition as the database's function reads it.
function testOf(column: Column, asked: unknown): Json {
  const base = {
    kind: 'field',
    column: column.name,
    type: column.type,
    many: column.isMany,
    order: column.order,
    ...(column.values ? { values: column.values } : {}),
  };

  if (!isLimits(asked)) {
    return { ...base, op: 'is', value: asked };
  }

  if ('empty' in asked) {
    return { ...base, op: 'empty', value: asked['empty'] };
  }

  if ('in' in asked) {
    return { ...base, op: 'in', value: asked['in'] };
  }

  if ('not' in asked) {
    return { ...base, op: 'not', value: asked['not'] };
  }

  if ('contains' in asked) {
    return { ...base, op: 'contains', value: asked['contains'] };
  }

  const { min, max } = asked;

  return { ...base, op: 'range', ...(min === undefined ? {} : { min }), ...(max === undefined ? {} : { max }) };
}

function conditionOf(table: Table, condition: StoredCondition): Json {
  switch (condition.kind) {
    case 'where':
      return {
        kind: 'and',
        conditions: Object.entries(condition.where).map(([field, asked]) => testOf(columnNamed(table, field), asked)),
      };

    case 'not':
      return { kind: 'not', condition: conditionOf(table, condition.condition) };

    default:
      return { kind: condition.kind, conditions: condition.conditions.map((each) => conditionOf(table, each)) };
  }
}

function queryOf(table: Table, { where, sort, page }: StoredQuery): Json {
  return {
    ...(where === undefined ? {} : { where: conditionOf(table, where) }),
    ...(sort === undefined ? {} : {
      sort: sort.map(([field, direction]) => {
        const { name, isMany, order, values } = columnNamed(table, field);

        return { column: name, many: isMany, order, direction, ...(values ? { values } : {}) };
      }),
    }),
    ...(page === undefined ? {} : { page }),
  };
}

// How far an entity's rows are from those that point to nothing: what they point to is written first, and
// deleted last, as the tables' policies ask the rows a row belongs to.
function depthsOf(model: Model): ReadonlyMap<string, number> {
  const depths = new Map<string, number>();

  const depthOf = (entity: string, path: readonly string[]): number => {
    const known = depths.get(entity);

    if (known !== undefined || path.includes(entity)) {
      return known ?? 0;
    }

    const targets = Object.values(storedFieldsOf(model.entities[entity] as AnyEntity))
      .flatMap((field) => targetOf(field) ?? [])
      .filter((target) => target !== entity && target in model.entities);
    const depth = Math.max(-1, ...targets.map((target) => depthOf(target, [...path, entity]))) + 1;

    depths.set(entity, depth);

    return depth;
  };

  for (const entity of Object.keys(model.entities)) {
    depthOf(entity, []);
  }

  return depths;
}

type Seen = {
  /** The version the transaction saw first; `null`: no such row. */
  readonly version: string | null;
  /** Its place among the rows as they were first put. */
  readonly sequence: number;
};

/**
 * A store in a Supabase database, by the client the app made: so with its user's login. The tables
 * and the functions it calls are made by `supabaseSchema()`.
 *
 * ```ts
 * const backend = connect(engine, { store: supabaseStore(client, domain.model), files: supabaseFiles(client) });
 * ```
 *
 * - A transaction's changes are sent together at its end, and kept all or not at all. A row it read
 *   that somebody else changed meanwhile is a `conflict`.
 * - What is read is not one moment's: each question is a request of its own.
 */
function supabaseStore(client: Client, model: Model, options: SupabaseOptions = {}): Store {
  const names = namesOf(options);
  const depths = depthsOf(model);

  async function call<R>(name: string, args: Json): Promise<R> {
    const { data, error } = await client.rpc(name, args);

    if (error !== null) {
      throw error.code === CONFLICT_CODE
        ? new DataError({ kind: 'conflict' })
        : error.code === FORBIDDEN_CODE
        ? new DataError({ kind: 'forbidden' })
        : new Error(`The database refused "${name}": ${error.message}`, { cause: error });
    }

    return data as R;
  }

  const records = (entity: string, query: StoredQuery) => {
    const table = tableOf(model, entity);

    return call<readonly Json[]>(names.rows, { entity: table.name, query: queryOf(table, query) });
  };

  const reader: StoreReader = {
    get: async (entity, id) => {
      const [record] = await records(entity, { where: { kind: 'where', where: { id } } });

      return record && rowOfRecord(model, entity, record);
    },

    rows: async (entity, query = {}) => (await records(entity, query)).map((each) => rowOfRecord(model, entity, each)),

    count: (entity, { where } = {}) => {
      const table = tableOf(model, entity);

      return call<number>(names.count, {
        entity: table.name,
        query: queryOf(table, where === undefined ? {} : { where }),
      });
    },
  };

  async function transaction<R>(run: (transaction: StoreTransaction) => Promise<R>): Promise<R> {
    const seen = new Map<string, Seen>();
    // By entity and id, what the transaction made of a row; `null`: deleted.
    const changed = new Map<string, Map<string, StoredRow | null>>();
    const keyOf = (entity: string, id: string) => `${entity}\n${id}`;

    const note = (entity: string, id: string, record: Json | undefined) => {
      if (!seen.has(keyOf(entity, id))) {
        seen.set(keyOf(entity, id), {
          version: record === undefined ? null : String(record['_version']),
          sequence: record === undefined ? Number.POSITIVE_INFINITY : Number(record['_seq']),
        });
      }
    };

    const read = async (entity: string, query: StoredQuery) => {
      const found = await records(entity, query);

      for (const each of found) {
        note(entity, String(each['id']), each);
      }

      return found.map((each) => rowOfRecord(model, entity, each));
    };

    // The rows of a query with what the transaction changed: a changed row in its place, a new one last.
    const rows = async (entity: string, query: StoredQuery = {}) => {
      const changes = changed.get(entity);

      if (changes === undefined || changes.size === 0) {
        return read(entity, query);
      }

      const { where, sort, page } = query;
      const definition = model.entities[entity] as AnyEntity;
      const fits = (row: StoredRow) => where === undefined || matches(definition, row, where);
      const stored = (await read(entity, where === undefined ? {} : { where })).filter((row) => !changes.has(row.id));
      const own = [...changes.values()].filter((row) => row !== null).filter(fits);
      const sequenceOf = (row: StoredRow) => seen.get(keyOf(entity, row.id))?.sequence ?? Number.POSITIVE_INFINITY;
      const all = [...stored, ...own].toSorted((a, b) => {
        const [x, y] = [sequenceOf(a), sequenceOf(b)];

        return x === y ? 0 : x < y ? -1 : 1;
      });
      const ordered = sort === undefined ? all : sorted(definition, all, sort);

      return page === undefined ? ordered : ordered.slice(page.offset, page.offset + page.limit);
    };

    const value = await run({
      get: async (entity, id) => {
        const own = changed.get(entity)?.get(id);

        if (own !== undefined) {
          return own ?? undefined;
        }

        const [record] = await records(entity, { where: { kind: 'where', where: { id } } });

        note(entity, id, record);

        return record && rowOfRecord(model, entity, record);
      },

      rows,

      count: async (entity, { where } = {}) =>
        (changed.get(entity)?.size ?? 0) === 0
          ? reader.count(entity, where === undefined ? {} : { where })
          : (await rows(entity, where === undefined ? {} : { where })).length,

      put: async (entity, row) => {
        changed.getOrInsertComputed(entity, () => new Map()).set(row.id, row);
      },

      delete: async (entity, id) => {
        changed.getOrInsertComputed(entity, () => new Map()).set(id, null);
      },
    });

    const all = [...changed].flatMap(([entity, changes]) =>
      [...changes].flatMap(([id, row]) => {
        const table = tableOf(model, entity);
        const first = seen.get(keyOf(entity, id));
        const expected = first === undefined ? {} : { expected: first.version };
        const write = { entity: table.name, id, ...expected, ...(row === null ? {} : { row: recordOf(table, row) }) };

        // Made and deleted within the transaction: nothing of it is kept.
        return row === null && first?.version === null ? [] : [{ write, depth: depths.get(entity) ?? 0 }];
      })
    );
    const writes = [
      ...all.filter(({ write }) => 'row' in write).toSorted((a, b) => a.depth - b.depth),
      ...all.filter(({ write }) => !('row' in write)).toSorted((a, b) => b.depth - a.depth),
    ].map(({ write }) => write);

    if (writes.length > 0) {
      await call(names.apply, { writes });
    }

    return value;
  }

  return Object.freeze({ read: <R>(run: (reader: StoreReader) => Promise<R>) => run(reader), transaction });
}
