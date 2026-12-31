import type { FieldData } from '../api/index.js';
import { isObject } from './read.js';

export { compareValues, isBlank, isPlain, sameValue };

type Temporals =
  | Temporal.PlainDate
  | Temporal.PlainDateTime
  | Temporal.PlainTime
  | Temporal.ZonedDateTime
  | Temporal.Instant;

type Compare = (a: unknown, b: unknown) => number;

const temporals = [
  Temporal.PlainDate,
  Temporal.PlainDateTime,
  Temporal.PlainTime,
  Temporal.ZonedDateTime,
  Temporal.Instant,
] as const;

const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

const isTemporal = (value: unknown): value is Temporals => temporals.some((type) => value instanceof type);

/** An object of names and values, not a value like a date. */
const isPlain = (value: unknown): value is Readonly<Record<string, unknown>> => isObject(value) && !isTemporal(value);

/** No value, also an empty list. */
const isBlank = (value: unknown) =>
  value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);

/** Two values in the order of their field, an empty one last: a choice's and a state's by their list. */
function compareValues(field: FieldData, a: unknown, b: unknown): number {
  if (isBlank(a) || isBlank(b)) {
    return Number(isBlank(a)) - Number(isBlank(b));
  }

  // Of several, the first one counts.
  const [x, y] = [a, b].map((each) => (Array.isArray(each) ? each[0] : each)).map((each) =>
    isPlain(each) ? each['is'] : each
  );
  const order = field.kind === 'choice'
    ? field.values
    : field.kind === 'oneOf'
    ? Object.keys(field.states)
    : undefined;

  if (order !== undefined) {
    return order.indexOf(String(x)) - order.indexOf(String(y));
  }

  if (typeof x === 'string' && typeof y === 'string') {
    return collator.compare(x, y);
  }

  if (isTemporal(x) && isTemporal(y) && x.constructor === y.constructor) {
    return (x.constructor as unknown as { compare: Compare }).compare(x, y);
  }

  return Number(x) - Number(y);
}

/** Whether two values are the same: empty ones alike, dates by their value, lists and objects by their parts. */
function sameValue(a: unknown, b: unknown): boolean {
  if (isBlank(a) || isBlank(b)) {
    return isBlank(a) && isBlank(b);
  }

  if (isTemporal(a) || isTemporal(b)) {
    return isTemporal(a) && isTemporal(b) && a.constructor === b.constructor && String(a) === String(b);
  }

  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((each, index) => sameValue(each, b[index]));
  }

  if (isPlain(a) && isPlain(b)) {
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((key) => sameValue(a[key], b[key]));
  }

  return Object.is(a, b);
}
