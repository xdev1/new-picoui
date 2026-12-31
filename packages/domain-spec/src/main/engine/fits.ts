import type { FieldData } from '../api/index.js';
import { compareValues, isBlank, isPlain, sameValue } from '../reading/compare.js';

export { fitsValue, limitNames };

type Limits = {
  readonly empty?: boolean;
  readonly in?: readonly unknown[];
  readonly not?: unknown;
  readonly contains?: string;
  readonly min?: unknown;
  readonly max?: unknown;
};

const limitNames = ['empty', 'in', 'not', 'contains', 'min', 'max'];

/**
 * Whether a field's value is what a condition asks for: a value, or one of `{ in }`, `{ not }`,
 * `{ empty }`, `{ contains }`, `{ min, max }`. Of several values one fits; a state by its name.
 */
function fitsValue(
  field: FieldData,
  value: unknown,
  wanted: unknown,
  compare: (field: FieldData, value: unknown, limit: unknown) => number = compareValues,
): boolean {
  const values = (Array.isArray(value) ? value : [value])
    .filter((each) => !isBlank(each))
    .map((each) => (isPlain(each) && 'is' in each ? each['is'] : each));

  if (!isPlain(wanted)) {
    return values.some((each) => sameValue(each, wanted));
  }

  const unknown = Object.keys(wanted).find((name) => !limitNames.includes(name));

  if (unknown !== undefined) {
    throw new Error(`There is no condition "${unknown}".`);
  }

  const asked = Object.keys(wanted);

  if (asked.length > 1 && !asked.every((name) => name === 'min' || name === 'max')) {
    throw new Error(`A condition asks one thing at a time, not "${asked.join('" and "')}".`);
  }

  const { empty, in: among, not, contains, min, max } = wanted as Limits;

  if (empty !== undefined) {
    return empty === (values.length === 0);
  }

  if (not !== undefined) {
    return !values.some((each) => sameValue(each, not));
  }

  return values.some((each) =>
    (among === undefined || among.some((one) => sameValue(each, one)))
    && (contains === undefined || String(each).toLowerCase().includes(contains.toLowerCase()))
    && (min === undefined || compare(field, each, min) >= 0)
    && (max === undefined || compare(field, each, max) <= 0)
  );
}
