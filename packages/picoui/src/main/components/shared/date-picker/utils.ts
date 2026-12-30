export { withoutUndefined };

type GivenValues<T> = { [K in keyof T]?: Exclude<T[K], undefined> };

// The keys that are set: an `undefined` key is left out, so it hides nothing when spread over defaults.
function withoutUndefined<T extends object>(value: T): GivenValues<T> {
  return Object.fromEntries(Object.entries(value).filter(([, each]) => each !== undefined)) as GivenValues<T>;
}
