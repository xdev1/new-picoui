export { plain };

/**
 * A value as JSON has it: a day or a time as its text. `special` gives what is sent for a value
 * that has no place in JSON; `undefined`: as it is.
 */
function plain(value: unknown, special?: (value: unknown) => unknown): unknown {
  const other = special?.(value);

  if (other !== undefined) {
    return other;
  }

  if (typeof value !== 'object' || value === null) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((each) => plain(each, special));
  }

  return Object.getPrototypeOf(value) === Object.prototype
    ? Object.fromEntries(Object.entries(value).map(([key, each]) => [key, plain(each, special)]))
    : String(value);
}
