export { changesOf, initialOf };

type Values = Readonly<Record<string, unknown>>;

const same = (a: unknown, b: unknown): boolean =>
  Array.isArray(a) && Array.isArray(b)
    ? a.length === b.length && a.every((each, index) => Object.is(each, b[index]))
    : Object.is(a, b);

// An empty text is no value: a field cannot tell them apart.
const valueOf = (value: unknown): unknown => value === undefined || value === '' ? null : value;

/** The fields with another value than the record has, an emptied one `null`. */
function changesOf(record: Values, values: Values, keys: readonly string[]): Record<string, unknown> {
  return Object.fromEntries(
    keys.filter((key) => !same(valueOf(record[key]), valueOf(values[key]))).map((key) => [key, valueOf(values[key])]),
  );
}

/** A form's start values from a record: what it does not have is left out, so the field is empty. */
function initialOf(record: Values, keys: readonly string[]): Record<string, unknown> {
  return Object.fromEntries(
    keys.filter((key) => record[key] !== undefined && record[key] !== null).map((key) => [key, record[key]]),
  );
}
