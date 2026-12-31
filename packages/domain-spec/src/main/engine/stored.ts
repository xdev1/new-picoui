import type {
  AnyEntity,
  AnyWhere,
  Condition,
  DomainData,
  FieldData,
  Fields,
  StoredCondition,
  StoredRow,
  StoredSort,
  StoredWhere,
} from '../api/index.js';
import { compareValues, isBlank, isPlain } from '../reading/compare.js';
import { singleOf } from '../reading/fields.js';
import { fieldsToJson, valueToJson } from '../reading/json.js';
import { readFields, readValue } from '../reading/read.js';
import { fitsValue, limitNames } from './fits.js';
import type { Row } from './rows.js';

export type { StoredPart };
export { isCompared, matches, rowOf, sorted, storedFieldsOf, storedOf, storedOrder, storedPart, storedValues };

/** What of a condition a store answers, and whether that is all of it. */
type StoredPart = { readonly where?: StoredCondition; readonly isWhole: boolean };

type Options = {
  /** A name that is no field: a filter of the entity. */
  readonly isFilter?: (name: string) => boolean;
  /** Whether who asks may be asked by a restricted field. */
  readonly seesRestricted: boolean;
};

// The kinds whose values a store compares itself. Of the times, those whose texts are in their order.
const storedKinds = [
  'text',
  'longText',
  'email',
  'url',
  'number',
  'choice',
  'belongsTo',
  'boolean',
  'date',
  'time',
  'instant',
  'dateTime',
];

const idField = { kind: 'text' } as FieldData;

const storedFields = new WeakMap<AnyEntity, Fields>();
const rows = new WeakMap<StoredRow, Row>();

/**
 * Whether a store compares a field's values itself, in a query's `where` and `sort`: so whether it
 * needs them one by one (a column of a table), not only as a part of the row.
 */
const isCompared = (field: FieldData): boolean =>
  storedKinds.includes(field.kind) && !(field.kind === 'dateTime' && field.zone);

/** The fields of an entity that are stored: not the computed ones. */
function storedFieldsOf(entity: AnyEntity): Fields {
  return storedFields.getOrInsertComputed(
    entity,
    () => Object.fromEntries(Object.entries(entity.fields as Fields).filter(([, { computed }]) => !computed)) as Fields,
  );
}

/** A stored row with its values read. The same one for the same stored row. */
function rowOf(fields: Fields, stored: StoredRow): Row {
  return rows.getOrInsertComputed(
    stored,
    () => Object.freeze({ ...stored, values: readFields(fields, stored.values, '', []) }),
  );
}

function storedOf(fields: Fields, row: Row): StoredRow {
  return Object.freeze({ ...row, values: fieldsToJson(fields, row.values) });
}

/**
 * Whether a stored row is what a stored query's `where` asks for: for a store that filters its rows
 * itself.
 */
function matches(entity: AnyEntity, stored: StoredRow, condition: StoredCondition): boolean {
  switch (condition.kind) {
    case 'where': {
      const fields = storedFieldsOf(entity);
      const row = rowOf(fields, stored);

      return Object.entries(condition.where).every(([name, json]) => {
        const field = fieldNamed(fields, name);
        const value = name === 'id' ? row.id : row.values[name];

        return fitsValue(field, value, wantedOf(field, json));
      });
    }

    case 'not':
      return !matches(entity, stored, condition.condition);

    case 'and':
      return condition.conditions.every((each) => matches(entity, stored, each));

    case 'or':
      return condition.conditions.some((each) => matches(entity, stored, each));
  }
}

/** Stored rows in the order of a stored query's `sort`: for a store that sorts its rows itself. */
function sorted(entity: AnyEntity, all: readonly StoredRow[], sort: StoredSort): readonly StoredRow[] {
  const fields = storedFieldsOf(entity);
  const order = sort.map(([name, direction]) => ({
    name,
    field: fieldNamed(fields, name),
    sign: direction === 'desc' ? -1 : 1,
  }));
  const valueOf = (stored: StoredRow, name: string) => (name === 'id' ? stored.id : rowOf(fields, stored).values[name]);

  return all.toSorted((a, b) => {
    for (const { name, field, sign } of order) {
      const [x, y] = [valueOf(a, name), valueOf(b, name)];
      const compared = compareValues(field, x, y);

      if (compared !== 0) {
        // An empty value is last in both directions.
        return isBlank(x) || isBlank(y) ? compared : compared * sign;
      }
    }

    return a.position - b.position;
  });
}

function fieldNamed(fields: Fields, name: string): FieldData {
  const field = name === 'id' ? idField : fields[name];

  if (field === undefined) {
    throw new Error(`"${name}" is no stored field.`);
  }

  return field;
}

// What a stored condition asks for, read from its JSON.
function wantedOf(field: FieldData, json: unknown): unknown {
  const single = singleOf(field);
  const read = (value: unknown) => readValue(single, value, '', []);

  if (!isPlain(json)) {
    return read(json);
  }

  return Object.fromEntries(
    Object.entries(json).map(([name, value]) => [
      name,
      name === 'in'
        ? (value as readonly unknown[]).map(read)
        : name === 'empty' || name === 'contains'
        ? value
        : read(value),
    ]),
  );
}

/**
 * The part of a condition on an entity's records that a store answers: what asks stored fields of
 * the record itself for plain values. Of an `and`, the parts that are; anything else as a whole or
 * not at all.
 */
function storedPart(domain: DomainData, entity: AnyEntity, condition: Condition, options: Options): StoredPart {
  const whole = wholeOf(domain, entity, condition, options);

  if (whole !== undefined) {
    return { where: whole, isWhole: true };
  }

  const parts = condition.kind === 'and'
    ? condition.conditions.flatMap((each) => storedPart(domain, entity, each, options).where ?? [])
    : condition.kind === 'where'
    ? [{ kind: 'where' as const, where: storedValues(domain, entity, condition.where, options) }]
      .filter(({ where }) => Object.keys(where).length > 0)
    : [];

  return parts.length === 0
    ? { isWhole: false }
    : {
      where: parts.length === 1 && parts[0] !== undefined ? parts[0] : { kind: 'and', conditions: parts },
      isWhole: false,
    };
}

function wholeOf(
  domain: DomainData,
  entity: AnyEntity,
  condition: Condition,
  options: Options,
): StoredCondition | undefined {
  switch (condition.kind) {
    case 'where': {
      const where = storedValues(domain, entity, condition.where, options);

      return Object.keys(where).length === Object.keys(condition.where).length ? { kind: 'where', where } : undefined;
    }

    case 'exists':
      return undefined;

    case 'not': {
      const inner = wholeOf(domain, entity, condition.condition, options);

      return inner && { kind: 'not', condition: inner };
    }

    default: {
      const inner = condition.conditions.map((each) => wholeOf(domain, entity, each, options));

      return inner.every((each) => each !== undefined) ? { kind: condition.kind, conditions: inner } : undefined;
    }
  }
}

/** The conditions by field that a store answers, as JSON. */
function storedValues(domain: DomainData, entity: AnyEntity, where: AnyWhere, options: Options): StoredWhere {
  return Object.fromEntries(
    Object.entries(where).flatMap(([name, given]) => {
      const field = storedField(entity, name, options);
      const json = field && asked(domain, field, given);

      return json === undefined ? [] : [[name, json]];
    }),
  );
}

/** A sort a store does itself, or `undefined` if a path of it is no stored field. */
function storedOrder(
  entity: AnyEntity,
  order: readonly (readonly [path: string, direction: 'asc' | 'desc'])[],
  options: Options,
): StoredSort | undefined {
  return order.every(([path]) => storedField(entity, path, options) !== undefined) ? order : undefined;
}

function storedField(entity: AnyEntity, name: string, { isFilter, seesRestricted }: Options): FieldData | undefined {
  if (isFilter?.(name) === true) {
    return undefined;
  }

  if (name === 'id') {
    return idField;
  }

  const fields = storedFieldsOf(entity);
  const field = Object.hasOwn(fields, name) ? fields[name] : undefined;

  const isStored = field !== undefined && isCompared(field) && (seesRestricted || !field.restricted);

  return isStored ? field : undefined;
}

// What is asked of a field as JSON, or `undefined` if a store cannot be asked for it.
function asked(domain: DomainData, field: FieldData, given: unknown): unknown {
  const single = singleOf(field);

  const plain = (value: unknown) => {
    if (isPlain(value)) {
      // Only today has a value here, and only a day is compared with it as a text.
      return value['ref'] === 'today' && field.kind === 'date' ? String(domain.today()) : undefined;
    }

    return isBlank(value) || Array.isArray(value) ? undefined : valueToJson(single, value);
  };

  if (!isPlain(given) || 'ref' in given) {
    return plain(given);
  }

  const names = Object.keys(given);
  const isOne = names.length === 1 || names.every((name) => name === 'min' || name === 'max');

  if (names.length === 0 || !isOne || names.some((name) => !limitNames.includes(name))) {
    return undefined;
  }

  const coded = names.map((name) => {
    const value = given[name];

    if (name === 'empty') {
      return typeof value === 'boolean' ? value : undefined;
    }

    if (name === 'contains') {
      return typeof value === 'string' ? value : undefined;
    }

    if (name === 'in') {
      const all = Array.isArray(value) ? value.map(plain) : [undefined];

      return all.every((each) => each !== undefined) ? all : undefined;
    }

    return plain(value);
  });

  return coded.every((each) => each !== undefined)
    ? Object.fromEntries(names.map((name, index) => [name, coded[index]]))
    : undefined;
}
