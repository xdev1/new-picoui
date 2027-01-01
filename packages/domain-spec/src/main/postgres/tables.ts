import type { AnyEntity } from '../api/index.js';
import { storedFieldsOf } from '../engine/rows.js';

export {
  INSTALLED,
  inSchema,
  isRelation,
  jsonAt,
  quoted,
  referenceColumn,
  referencesOf,
  TENANT_SETTING,
  TEXT_ORDER,
  textAt,
};

/** The setting a transaction names its tenant by, which the tables' policies read. */
const TENANT_SETTING = 'app.tenant_id';

/** The table with the domain that is installed. No entity has such a name. */
const INSTALLED = '_installed';

/** The collation the texts are sorted by. */
const TEXT_ORDER = '_text_order';

// PostgreSQL cuts a longer name off, so two of them might become one.
const MAX_NAME_BYTES = 63;

/** A name as SQL has it. */
function quoted(name: string): string {
  if (name === '' || name.includes('\0') || new TextEncoder().encode(name).length > MAX_NAME_BYTES) {
    throw new RangeError(`PostgreSQL has no name "${name}": at most ${MAX_NAME_BYTES} bytes.`);
  }

  return `"${name.replaceAll('"', '""')}"`;
}

const inSchema = (schema: string, name: string) => `${quoted(schema)}.${quoted(name)}`;

/** Whether a field, also an installed one (JSON), names one other record. */
const isRelation = (field: unknown): boolean => {
  const { kind, multiple } = field as { readonly kind?: unknown; readonly multiple?: unknown };

  return kind === 'relation' && multiple !== true;
};

/**
 * The column of a relation, made by the database from the row's values. It is there for its index:
 * under a policy the database uses none on an expression over JSON.
 */
const referenceColumn = (field: string) => `ref_${field}`;

/** The fields of an entity that have such a column. */
const referencesOf = (entity: AnyEntity): readonly string[] =>
  Object.entries(storedFieldsOf(entity)).filter(([, field]) => isRelation(field)).map(([name]) => name);

// The names of a path have letters, digits and "_" only.
const literalOf = (path: readonly string[]) => `'{${path.join(',')}}'`;

/** The value at a path of a JSON column as a text; an empty one is none. */
const textAt = (column: string, path: readonly string[]) => `nullif(${column} #>> ${literalOf(path)}, '')`;

/** The value at a path of a JSON column as JSON; an empty one is none. */
const jsonAt = (column: string, path: readonly string[]) =>
  `nullif(nullif(nullif(${column} #> ${literalOf(path)}, 'null'), '""'), '[]')`;
