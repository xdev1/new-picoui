import type { AnyFieldSpec } from '../api/index.js';

export { compareValues, isEmpty, readPath, sameValue };

type Comparable = { compare?: unknown };

const isTemporal = (value: unknown): value is Comparable =>
  value instanceof Temporal.PlainDate
  || value instanceof Temporal.PlainDateTime
  || value instanceof Temporal.PlainTime
  || value instanceof Temporal.ZonedDateTime
  || value instanceof Temporal.Instant;

/** Empty: `undefined`, `null`, `''`, an empty list. */
const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);

/** The value of a path (`address.city`). */
function readPath(values: Readonly<Record<string, unknown>>, path: string): unknown {
  let current: unknown = values;

  for (const part of path.split('.')) {
    if (typeof current !== 'object' || current === null) {
      return undefined;
    }

    current = (current as Record<string, unknown>)[part];
  }

  return current;
}

/**
 * Two values in the order of a field: a choice by the order of its values, Temporal's by time, texts by the
 * language's rules; an empty value last.
 */
function compareValues(field: AnyFieldSpec | undefined, a: unknown, b: unknown, collator: Intl.Collator): number {
  if (isEmpty(a) || isEmpty(b)) {
    return isEmpty(a) ? (isEmpty(b) ? 0 : 1) : -1;
  }

  if (field?.kind === 'choice' && field.values !== undefined) {
    return field.values.indexOf(String(a)) - field.values.indexOf(String(b));
  }

  if (isTemporal(a) && isTemporal(b)) {
    return temporalCompare(a, b);
  }

  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }

  if (typeof a === 'boolean' && typeof b === 'boolean') {
    return Number(a) - Number(b);
  }

  return collator.compare(String(a), String(b));
}

function temporalCompare(a: Comparable, b: Comparable): number {
  const compare = (a.constructor as { compare?: (x: unknown, y: unknown) => number }).compare;

  return compare === undefined ? 0 : compare(a, b);
}

/** Whether two values are the same: empty ones alike, Temporal's by value, lists and objects by their parts. */
function sameValue(a: unknown, b: unknown): boolean {
  if (isEmpty(a) && isEmpty(b)) {
    return true;
  }

  if (isTemporal(a) && isTemporal(b)) {
    return a.constructor === b.constructor && temporalCompare(a, b) === 0;
  }

  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((each, index) => sameValue(each, b[index]));
  }

  if (typeof a === 'object' && a !== null && typeof b === 'object' && b !== null) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);

    return [...keys].every((key) =>
      sameValue((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])
    );
  }

  return Object.is(a, b);
}
