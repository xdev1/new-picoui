export { constant, withoutUndefined };

// Makes a value a constant: freezes it deeply, and its type is that of its literal (like `as const`).
function constant<const T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    for (const child of Object.values(value)) {
      constant(child);
    }

    Object.freeze(value);
  }

  return value;
}

type GivenValues<T> = { [K in keyof T]?: Exclude<T[K], undefined> };

// The keys that are set: an `undefined` key is left out, so it hides nothing when spread over defaults.
function withoutUndefined<T extends object>(value: T): GivenValues<T> {
  return Object.fromEntries(Object.entries(value).filter(([, each]) => each !== undefined)) as GivenValues<T>;
}
