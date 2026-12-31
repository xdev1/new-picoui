import type {
  AnyEntity,
  CheckedCondition,
  CheckedOperand,
  DomainData,
  FieldData,
  Fields,
  Problem,
} from '../api/index.js';
import { and, conditionOf, not, or, today } from '../dsl/conditions.js';
import type { OperandReader } from '../reading/check-condition.js';
import { checkCondition, QueryError, queryScope, readOperand } from '../reading/check-condition.js';
import { singleOf, targetOf } from '../reading/fields.js';
import { fieldsToJson, valueToJson } from '../reading/json.js';
import { ownOf } from '../reading/own.js';
import { isObject, readFields, readValue } from '../reading/read.js';
import { plain } from './plain.js';

export type { Json };
export {
  changesToJson,
  conditionFromJson,
  conditionToJson,
  entityOf,
  recordFromJson,
  recordToJson,
  relatedFromJson,
  sentFields,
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
      const field = ownOf(fields, name);

      return [name, field === undefined ? value : valueToJson(field, value) ?? null];
    }),
  );
}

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

const timedKinds = ['date', 'dateTime', 'time', 'instant'];

// A day or a time is read from its text; all else is in JSON as a record has it.
const readJson: OperandReader = (field: FieldData, written, at) => {
  const problems: Problem[] = [];
  const value = timedKinds.includes(field.kind) && typeof written === 'string'
    ? readValue(singleOf(field), written, at, problems)
    : written;

  if (problems.length > 0) {
    throw new QueryError('value', at, `The condition on "${at}": "${String(written)}" is no ${field.kind}.`);
  }

  return readOperand(field, value, at);
};

/** A query's condition from JSON, as in code: checked, each value read by the field at its path. */
function conditionFromJson(domain: DomainData, entity: string, json: unknown): unknown {
  const read = (each: unknown): object => {
    const { kind, where, condition, conditions } = isObject(each) ? each : {};

    if (kind === 'where' && isObject(where)) {
      return where;
    }

    if (kind === 'not') {
      return not(read(condition));
    }

    if ((kind === 'and' || kind === 'or') && Array.isArray(conditions)) {
      return (kind === 'and' ? and : or)(...conditions.map(read));
    }

    throw new WireError([{ field: 'where', code: 'type' }]);
  };

  return writtenOf(checkCondition(domain, entity, read(json), queryScope, readJson));
}

// A checked condition of a query as it is written.
function writtenOf(condition: CheckedCondition): object {
  switch (condition.kind) {
    case 'compare':
      return { [condition.path]: writtenOperand(condition) };

    case 'empty':
      return { [condition.path]: { empty: true } };

    case 'filter':
      return { [condition.name]: condition.given };

    case 'not':
      return not(writtenOf(condition.condition));

    case 'and':
      return and(...condition.conditions.map(writtenOf));

    case 'or':
      return or(...condition.conditions.map(writtenOf));

    case 'exists':
      throw new Error('A query has no `exists()`.');
  }
}

const limitOf = (operand: CheckedOperand) => (operand.kind === 'values' ? operand.values[0] : today);

function writtenOperand({ operator, with: operand }: Extract<CheckedCondition, { kind: 'compare' }>): unknown {
  switch (operator) {
    case 'equals':
      return operand.kind === 'values' && operand.values.length !== 1 ? { in: operand.values } : limitOf(operand);

    case 'contains':
      return { contains: limitOf(operand) };

    case 'atLeast':
      return { min: limitOf(operand) };

    case 'atMost':
      return { max: limitOf(operand) };
  }
}

/**
 * A record's fields as they are sent: as JSON, and a group without any value as `{}`. So the other
 * end tells it from a group that was not asked for, or that the user may not see.
 */
function sentFields(fields: Fields, values: Values): Json {
  const empty = Object.entries(fields)
    .filter(([name, field]) => field.kind === 'group' && isObject(values[name]))
    .map(([name]) => [name, {}]);

  return { ...Object.fromEntries(empty), ...fieldsToJson(fields, values) };
}

/** A record as JSON, with what a user's has besides its fields: `hidden`, `related`, `can`. */
function recordToJson(domain: DomainData, entity: AnyEntity, record: Values): Json {
  const { id, version, hidden, related, can, ...values } = record;

  return {
    id,
    version,
    ...sentFields(entity.fields, values),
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
  const one = (each: unknown) => (isObject(each) ? { id: each['id'], ...sentFields(target.fields, each) } : each);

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
