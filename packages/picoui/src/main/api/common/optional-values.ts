export type { OptionalValues };

/**
 * Some of `T`'s values, e.g. a theme's keys to change. Each may also be given as `undefined`, also
 * with TypeScript's `exactOptionalPropertyTypes`; what that means, says what takes them.
 */
type OptionalValues<T> = { [K in keyof T]?: T[K] | undefined };
