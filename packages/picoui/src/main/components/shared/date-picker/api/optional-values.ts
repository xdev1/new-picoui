export type { OptionalValues };

/** Some of `T`'s values. One that is `undefined` is as if it was left out. */
type OptionalValues<T> = { [K in keyof T]?: T[K] | undefined };
