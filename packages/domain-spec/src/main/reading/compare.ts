import { isObject } from './read.js';

export { isBlank, isPlain, sameValue };

type Temporals =
  | Temporal.PlainDate
  | Temporal.PlainDateTime
  | Temporal.PlainTime
  | Temporal.ZonedDateTime
  | Temporal.Instant;

const temporals = [
  Temporal.PlainDate,
  Temporal.PlainDateTime,
  Temporal.PlainTime,
  Temporal.ZonedDateTime,
  Temporal.Instant,
] as const;

const isTemporal = (value: unknown): value is Temporals => temporals.some((type) => value instanceof type);

/** An object of names and values, not a value like a date. */
const isPlain = (value: unknown): value is Readonly<Record<string, unknown>> => isObject(value) && !isTemporal(value);

/** No value, also an empty list. */
const isBlank = (value: unknown) =>
  value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);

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
