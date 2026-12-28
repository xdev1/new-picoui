import type { AnyEntity, DataProvider, FindQuery, FindResult, RecordOf } from '../api/index.js';

export type { DataKey, DataQuery };
export { entityKey, isBelow, listQuery, ownKey, ownQuery, recordQuery, touches };

/** What data is kept under: the entity it is of, then what of it. */
type DataKey = readonly unknown[];

/** Data to load: what it is kept under, which says everything the load depends on, and the load. */
type DataQuery<T> = {
  readonly key: DataKey;
  readonly load: (signal: AbortSignal) => Promise<T>;
  /** A failed load is not tried again by itself. */
  readonly once?: boolean;
};

// The first part of a key of the app's own data; no entity's name is before it.
const OWN = '#own';

const entityKey = (entity: AnyEntity): DataKey => [entity.name];

/** The key of the app's own data: below the names of the entities it depends on. */
const ownKey = (dependsOn: readonly AnyEntity[], key: DataKey): DataKey => [
  OWN,
  dependsOn.map((entity) => entity.name),
  ...key,
];

/** Whether a key is one of those below another. */
const isBelow = (key: DataKey, prefix: DataKey): boolean =>
  prefix.every((part, index) => JSON.stringify(part) === JSON.stringify(key[index]));

/** Whether the data of a key is an entity's of these names, or the app's own that depends on one. */
function touches([first, second]: DataKey, names: ReadonlySet<string>): boolean {
  return first === OWN ? (second as readonly string[]).some((name) => names.has(name)) : names.has(String(first));
}

function recordQuery<E extends AnyEntity>(data: DataProvider, entity: E, id: string): DataQuery<RecordOf<E>> {
  return { key: [...entityKey(entity), 'get', id], load: (signal) => data.get(entity, id, signal), once: true };
}

function listQuery<E extends AnyEntity>(
  data: DataProvider,
  entity: E,
  query: FindQuery<E>,
): DataQuery<FindResult<E>> {
  return { key: [...entityKey(entity), 'find', query], load: (signal) => data.find(entity, query, signal) };
}

/** Data of the app's own (several lists, a summary) that depends on entities. */
function ownQuery<T>(
  data: DataProvider,
  key: DataKey,
  load: (data: DataProvider, signal: AbortSignal) => Promise<T>,
  dependsOn: readonly AnyEntity[],
): DataQuery<T> {
  return { key: ownKey(dependsOn, key), load: (signal) => load(data, signal) };
}
