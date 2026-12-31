import type { FieldData, Fields, Problem, StateFieldData } from '../api/index.js';
import { isMany, singleOf } from './fields.js';
import { ownOf } from './own.js';

export { initialValue, isEmpty, isObject, readFields, readValue };

type Values = Readonly<Record<string, unknown>>;

type Parse = { readonly from: (text: string) => unknown; readonly type: abstract new(...args: never) => unknown };

const isObject = (value: unknown): value is Values =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** No value: `undefined`, JSON's `null`, an empty text. */
const isEmpty = (value: unknown) => value === undefined || value === null || value === '';

/** What a field without a value has: nothing, but `false`, an empty list, a group of empty fields. */
function initialValue(field: FieldData): unknown {
  if (isMany(field) || field.kind === 'list') {
    return [];
  }

  switch (field.kind) {
    case 'boolean':
      return false;

    case 'group':
      return readFields(field.fields, {}, '', []);

    default:
      return undefined;
  }
}

/** The values of the fields from JSON; what is of a wrong type is among the problems. Other names are left out. */
function readFields(fields: Fields, input: Values, path: string, problems: Problem[]): Values {
  const values: Record<string, unknown> = {};

  for (const [name, field] of Object.entries(fields)) {
    // Not what an object inherits (`constructor`).
    const value = readValue(field, Object.hasOwn(input, name) ? input[name] : undefined, `${path}${name}`, problems);

    if (value !== undefined) {
      values[name] = value;
    }
  }

  return values;
}

/** One value from JSON, or `undefined`. */
function readValue(field: FieldData, input: unknown, path: string, problems: Problem[]): unknown {
  if (isEmpty(input)) {
    return initialValue(field);
  }

  if (!isMany(field)) {
    return readOne(field, input, path, problems);
  }

  if (!Array.isArray(input)) {
    return wrong(path, problems);
  }

  const single = singleOf(field);

  return input.map((each) => readOne(single, each, path, problems)).filter((each) => each !== undefined);
}

function readOne(field: FieldData, input: unknown, path: string, problems: Problem[]): unknown {
  switch (field.kind) {
    case 'text':
    case 'longText':
    case 'email':
    case 'url':
    case 'password':
      // A letter with an accent has one form, however it was typed.
      return typeof input === 'string' ? input.normalize('NFC') : wrong(path, problems);

    case 'choice':
    case 'belongsTo':
      return typeof input === 'string' ? input : wrong(path, problems);

    case 'number':
      return typeof input === 'number' && Number.isFinite(input) ? input : wrong(path, problems);

    case 'boolean':
      return typeof input === 'boolean' ? input : wrong(path, problems);

    case 'date':
      return readTime({ from: Temporal.PlainDate.from, type: Temporal.PlainDate }, input, path, problems);

    case 'dateTime':
      return readTime(
        field.zone
          ? { from: Temporal.ZonedDateTime.from, type: Temporal.ZonedDateTime }
          : { from: Temporal.PlainDateTime.from, type: Temporal.PlainDateTime },
        input,
        path,
        problems,
      );

    case 'time':
      return readTime({ from: Temporal.PlainTime.from, type: Temporal.PlainTime }, input, path, problems);

    case 'instant':
      return readTime({ from: Temporal.Instant.from, type: Temporal.Instant }, input, path, problems);

    case 'group':
    case 'file':
      return isObject(input) ? readFields(field.fields, input, `${path}.`, problems) : wrong(path, problems);

    case 'list':
      return Array.isArray(input)
        ? input.map((each, index) =>
          isObject(each)
            ? readFields(field.fields, each, `${path}.${index}.`, problems)
            : wrong(`${path}.${index}`, problems)
        )
        : wrong(path, problems);

    case 'oneOf':
      return readState(field, input, path, problems);
  }
}

// A value of the own code is one already.
function readTime({ from, type }: Parse, input: unknown, path: string, problems: Problem[]): unknown {
  if (input instanceof type) {
    return input;
  }

  if (typeof input === 'string') {
    try {
      return from(input);
    } catch {
      // No such day, or no date at all.
    }
  }

  return wrong(path, problems);
}

function readState({ states }: StateFieldData, input: unknown, path: string, problems: Problem[]): unknown {
  const is = isObject(input) ? input['is'] : undefined;

  if (!isObject(input) || typeof is !== 'string') {
    return wrong(path, problems);
  }

  const fields = ownOf(states, is);

  if (fields === undefined) {
    problems.push({ field: path, code: 'choice' });

    return undefined;
  }

  return { is, ...readFields(fields, input, `${path}.`, problems) };
}

function wrong(field: string, problems: Problem[]): undefined {
  problems.push({ field, code: 'type' });
}
