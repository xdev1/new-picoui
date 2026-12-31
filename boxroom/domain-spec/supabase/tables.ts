import type { AnyEntity, FieldData, Fields, Model, StoredRow } from '../api/index.js';
import { isCompared, storedFieldsOf } from '../engine/stored.js';
import { isMany } from '../reading/fields.js';

export type { Column, ColumnType, SupabaseOptions, Table };
export { columnOf, namesOf, recordOf, rowOfRecord, tableOf };

type SupabaseOptions = {
  /** Before the name of every table and function, for several apps in one database; none by default. */
  readonly prefix?: string;
};

/** What a column's values are, by which they are compared and written into a query. */
type ColumnType = 'text' | 'number' | 'boolean' | 'date' | 'time' | 'instant' | 'dateTime';

/** A field that has a column of its own: one the database is asked by. */
type Column = {
  readonly field: string;
  readonly name: string;
  readonly type: ColumnType;
  /** Several values, an array. */
  readonly isMany: boolean;
  /** How its values are in their order: a text without regard to case, a choice by its list. */
  readonly order: 'plain' | 'text' | 'choice';
  /** A choice's values, in their order. */
  readonly values?: readonly string[];
};

/** An entity's table: a column per field the database is asked by, the other fields together as JSON. */
type Table = {
  readonly name: string;
  readonly columns: readonly Column[];
  /** The stored fields without a column, kept in `_rest`. */
  readonly others: readonly string[];
};

type Names = {
  readonly table: (entity: string) => string;
  readonly rows: string;
  readonly count: string;
  readonly apply: string;
  readonly where: string;
  readonly key: string;
  readonly collation: string;
  readonly files: string;
  readonly installed: string;
};

/** A table's record, as the database gives and takes it: `id`, `_version`, `_position`, the columns, `_rest`. */
type TableRecord = Readonly<Record<string, unknown>>;

const tables = new WeakMap<Model, Map<string, Table>>();

const snake = (name: string) => name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

/** The names of what is in the database. Its own things start with `_`, which no entity's name does. */
function namesOf({ prefix = '' }: SupabaseOptions = {}): Names {
  if (!/^[a-z0-9_]*$/.test(prefix)) {
    throw new Error(`A prefix has small letters, digits and "_" only, not "${prefix}".`);
  }

  return {
    table: (entity) => `${prefix}${snake(entity)}`,
    rows: `${prefix}_rows`,
    count: `${prefix}_count`,
    apply: `${prefix}_apply`,
    where: `${prefix}_where`,
    key: `${prefix}_key`,
    collation: `${prefix}_text`,
    files: `${prefix}_files`,
    installed: `${prefix}_installed`,
  };
}

function typeOf(field: FieldData): ColumnType {
  switch (field.kind) {
    case 'number':
    case 'boolean':
    case 'date':
    case 'time':
    case 'instant':
    case 'dateTime':
      return field.kind;

    default:
      return 'text';
  }
}

function columnOf(name: string, field: FieldData): Column {
  const type = typeOf(field);

  return {
    field: name,
    name: snake(name),
    type,
    isMany: isMany(field),
    order: field.kind === 'choice' ? 'choice' : type === 'text' ? 'text' : 'plain',
    ...(field.kind === 'choice' ? { values: field.values } : {}),
  };
}

function tableOf(model: Model, entity: string): Table {
  return tables.getOrInsertComputed(model, () => new Map()).getOrInsertComputed(entity, () => {
    const definition = model.entities[entity] as AnyEntity | undefined;

    if (definition === undefined) {
      throw new Error(`The entity "${entity}" is not in the model.`);
    }

    const fields = Object.entries(storedFieldsOf(definition) as Fields);

    return {
      name: snake(entity),
      columns: fields.filter(([, field]) => isCompared(field)).map(([name, field]) => columnOf(name, field)),
      others: fields.filter(([, field]) => !isCompared(field)).map(([name]) => name),
    };
  });
}

const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);

/** A stored row as its table's record: every column, an empty one as `null`. */
function recordOf(table: Table, row: StoredRow): TableRecord {
  const columns = new Set(table.columns.map(({ field }) => field));

  return {
    id: row.id,
    _version: row.version,
    _position: row.position,
    ...Object.fromEntries(
      table.columns.map(({ field, name }) => [name, isEmpty(row.values[field]) ? null : row.values[field]]),
    ),
    _rest: Object.fromEntries(Object.entries(row.values).filter(([name]) => !columns.has(name))),
  };
}

// A time as the engine writes it; the database gives its own form (`14:30:00`, an offset in place of `Z`).
function textOf(type: ColumnType, value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  switch (type) {
    case 'time':
      return Temporal.PlainTime.from(value).toString();

    case 'instant':
      return Temporal.Instant.from(value).toString();

    case 'dateTime':
      return Temporal.PlainDateTime.from(value).toString();

    default:
      return value;
  }
}

/** A table's record as a stored row: its values in the fields' order, an empty one left out. */
function rowOfRecord(model: Model, entity: string, record: TableRecord): StoredRow {
  const table = tableOf(model, entity);
  const columns = new Map(table.columns.map((each) => [each.field, each]));
  const rest = (record['_rest'] ?? {}) as Record<string, unknown>;
  const fields = Object.keys(storedFieldsOf(model.entities[entity] as AnyEntity));
  const names = [...fields, ...Object.keys(rest).filter((name) => !fields.includes(name))];

  const values = names.flatMap((name) => {
    const column = columns.get(name);
    const stored = column === undefined ? rest[name] : record[column.name];
    const value = column === undefined
      ? stored
      : Array.isArray(stored)
      ? stored.map((each) => textOf(column.type, each))
      : textOf(column.type, stored);

    return isEmpty(value) ? [] : [[name, value] as const];
  });

  return {
    id: String(record['id']),
    version: String(record['_version']),
    position: Number(record['_position']),
    values: Object.fromEntries(values),
  };
}
