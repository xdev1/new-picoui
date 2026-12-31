import type { AnyEntity, DomainData, FieldData, Fields, Problem } from '../api/index.js';
import { and, conditionOf, not, or } from '../dsl/conditions.js';
import { singleOf, targetOf } from '../reading/fields.js';
import { fieldsToJson, valueToJson } from '../reading/json.js';
import { fieldAt } from '../reading/paths.js';
import { isObject, readFields, readValue } from '../reading/read.js';

export type { Json };
export {
  changesToJson,
  conditionFromJson,
  conditionToJson,
  entityOf,
  recordFromJson,
  recordToJson,
  relatedFromJson,
  WireError,
};

type Json = Readonly<Record<string, unknown>>;

type Values = Readonly<Record<string, unknown>>;

/** What was sent is not what the description says: the other end's mistake, or another version of it. */
class WireError extends Error {
  readonly problems: readonly Problem[];

  constructor(problems: readonly Problem[]) {
    super(
      `What was sent does not fit the domain: ${problems.map(({ field, code }) => `${field} ${code}`).join(', ')}.`,
    );

    this.name = 'WireError';
    this.problems = problems;
  }
}

function entityOf(domain: DomainData, name: unknown): AnyEntity {
  const entity = typeof name === 'string' && Object.hasOwn(domain.model.entities, name)
    ? domain.model.entities[name]
    : undefined;

  if (entity === undefined) {
    throw new WireError([{ field: 'entity', code: 'unknown' }]);
  }

  return entity;
}

/** The values that are given, each as JSON; an emptied one is `null`. Other names stay, for the engine to refuse. */
function changesToJson(fields: Fields, values: Values): Json {
  return Object.fromEntries(
    Object.entries(values).map(([name, value]) => {
      const field = Object.hasOwn(fields, name) ? fields[name] : undefined;

      return [name, field === undefined ? value : valueToJson(field, value) ?? null];
    }),
  );
}

// A text for a day or a time, all else as it is.
const plain = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(plain)
    : isObject(value) && Object.getPrototypeOf(value) === Object.prototype
    ? Object.fromEntries(Object.entries(value).map(([name, each]) => [name, plain(each)]))
    : typeof value === 'object' && value !== null
    ? String(value)
    : value;

/** A query's condition as JSON: always its tagged form, a day or a time as a text. */
function conditionToJson(written: unknown): Json {
  const condition = conditionOf(written);

  switch (condition.kind) {
    case 'where':
    case 'exists':
      return plain(condition) as Json;

    case 'not':
      return { kind: 'not', condition: conditionToJson(condition.condition) };

    default:
      return { kind: condition.kind, conditions: condition.conditions.map(conditionToJson) };
  }
}

const timed = ['date', 'dateTime', 'time', 'instant'];

/** A query's condition from JSON, as it is written in code: the values by the fields at their paths. */
function conditionFromJson(domain: DomainData, entity: string, json: unknown): unknown {
  const problems: Problem[] = [];
  const read = (each: unknown): unknown => {
    const { kind, where, condition, conditions } = isObject(each) ? each : {};

    if (kind === 'where' && isObject(where)) {
      return Object.fromEntries(
        Object.entries(where).map(([path, asked]) => [path, askedFromJson(domain, entity, path, asked, problems)]),
      );
    }

    if (kind === 'not') {
      return not(read(condition));
    }

    if ((kind === 'and' || kind === 'or') && Array.isArray(conditions)) {
      return (kind === 'and' ? and : or)(...conditions.map(read));
    }

    problems.push({ field: 'where', code: 'type' });

    return {};
  };

  const condition = read(json);

  if (problems.length > 0) {
    throw new WireError(problems);
  }

  return condition;
}

// What is asked of one path: a value, or an operator with its values. A named filter's value is read by its type.
function askedFromJson(domain: DomainData, entity: string, path: string, asked: unknown, problems: Problem[]): unknown {
  const field = Object.hasOwn(domain.filters[entity] ?? {}, path) || path === 'id' || path.endsWith('.id')
    ? undefined
    : fieldIn(domain, entity, path);
  const one = (value: unknown): unknown =>
    field !== undefined && timed.includes(field.kind) && typeof value === 'string'
      ? readValue(singleOf(field), value, `where.${path}`, problems)
      : value;

  if (!isObject(asked) || 'ref' in asked) {
    return one(asked);
  }

  return Object.fromEntries(
    Object.entries(asked).map(([operator, value]) => [
      operator,
      operator === 'in' && Array.isArray(value)
        ? value.map(one)
        : ['not', 'min', 'max'].includes(operator) && !isObject(value)
        ? one(value)
        : value,
    ]),
  );
}

// The engine says what is wrong with a path that is none.
function fieldIn(domain: DomainData, entity: string, path: string): FieldData | undefined {
  try {
    return fieldAt(domain.model, entity, path);
  } catch {
    return undefined;
  }
}

/** A record as JSON, with what a user's has besides its fields: `hidden`, `related`, `can`. */
function recordToJson(domain: DomainData, entity: AnyEntity, record: Values): Json {
  const { id, version, hidden, related, can, ...values } = record;

  return {
    id,
    version,
    ...fieldsToJson(entity.fields, values),
    ...(Array.isArray(hidden) && hidden.length > 0 ? { hidden } : {}),
    ...(isObject(related) && Object.keys(related).length > 0
      ? {
        related: Object.fromEntries(
          Object.entries(related).map(([name, other]) => [name, relatedToJson(domain, entity, name, other)]),
        ),
      }
      : {}),
    ...(can === undefined ? {} : { can }),
  };
}

const targetIn = (domain: DomainData, entity: AnyEntity, relation: string): AnyEntity =>
  entityOf(domain, targetOf((entity.fields as Fields)[relation]));

function relatedToJson(domain: DomainData, entity: AnyEntity, relation: string, other: unknown): unknown {
  const target = targetIn(domain, entity, relation);
  const one = (each: unknown) => (isObject(each) ? { id: each['id'], ...fieldsToJson(target.fields, each) } : each);

  return Array.isArray(other) ? other.map(one) : one(other);
}

// Only the fields that were sent: one that is left out is empty, or was not asked for.
function partFromJson(entity: AnyEntity, json: unknown, problems: Problem[]): Values {
  if (!isObject(json) || typeof json['id'] !== 'string') {
    problems.push({ field: `${entity.name}.id`, code: 'type' });

    return {};
  }

  const sent = Object.fromEntries(
    Object.entries(entity.fields as Fields).filter(([name]) => Object.hasOwn(json, name)),
  );

  return { id: json['id'], ...readFields(sent, json, `${entity.name}.`, problems) };
}

/** The records a relation may point to, or those a record names: each with what was asked of it. */
function relatedFromJson(entity: AnyEntity, json: unknown): unknown {
  const problems: Problem[] = [];
  const value = Array.isArray(json)
    ? json.map((each) => partFromJson(entity, each, problems))
    : partFromJson(entity, json, problems);

  if (problems.length > 0) {
    throw new WireError(problems);
  }

  return value;
}

/** A user's record from JSON. */
function recordFromJson(domain: DomainData, entity: AnyEntity, json: unknown): Values {
  const problems: Problem[] = [];
  const values = partFromJson(entity, json, problems);
  const { version, hidden, related, can } = isObject(json) ? json : {};

  if (typeof version !== 'string') {
    problems.push({ field: `${entity.name}.version`, code: 'type' });
  }

  if (problems.length > 0) {
    throw new WireError(problems);
  }

  return {
    ...values,
    version,
    hidden: Array.isArray(hidden) ? hidden : [],
    can,
    related: Object.fromEntries(
      Object.entries(isObject(related) ? related : {}).map(([name, other]) => [
        name,
        relatedFromJson(targetIn(domain, entity, name), other),
      ]),
    ),
  };
}
