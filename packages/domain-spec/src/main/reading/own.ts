export { ownOf };

/**
 * What a table has under a name, for every table of a description: only what is its own, never what
 * each object has (`constructor`).
 */
const ownOf = <V>(table: Readonly<Record<string, V>> | undefined, name: string | undefined): V | undefined =>
  table !== undefined && name !== undefined && Object.hasOwn(table, name) ? table[name] : undefined;
