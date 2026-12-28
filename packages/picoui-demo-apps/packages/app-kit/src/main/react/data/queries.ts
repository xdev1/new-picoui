import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

import type {
  AnyAction,
  AnyEntity,
  DataProvider,
  FindQuery,
  MovePosition,
  NewValuesOf,
  ParamsOf,
  RecordOf,
  ValuesOf,
} from '../../api/index.js';
import { relationsTo } from '../../shared/model.js';
import type { AppSpec } from '../api/index.js';
import { useKit } from '../shared/context.js';

export type { DataChanges, ListState, RecordState };
export { entityKey, findKey, ownKey, recordKey, useChanges, useData, useDataProvider, useList, useRecord };

// Every read of the kit is a query under `['app-kit', <entity>, …]`: a change invalidates its entity's and those of
// the entities related to it.
const ROOT = 'app-kit';

const STALE_TIME = 30_000;

const entityKey = (entity: AnyEntity): QueryKey => [ROOT, entity.name];

const findKey = (entity: AnyEntity, query: unknown): QueryKey => [...entityKey(entity), 'find', query];

const recordKey = (entity: AnyEntity, id: string): QueryKey => [...entityKey(entity), 'get', id];

// The app's own data, below the names of the entities it depends on.
const ownKey = (dependsOn: readonly AnyEntity[], key: readonly unknown[]): QueryKey => [
  ROOT,
  'own',
  ...dependsOn.map((entity) => entity.name),
  ...key,
];

/** The data provider of the `AppRoot` around. */
function useDataProvider(): DataProvider {
  const { data } = useKit();

  if (data === undefined) {
    throw new Error('app-kit: no data provider; give one to the AppRoot (`data`).');
  }

  return data;
}

/** A record as it loads: `undefined` while it loads, and when there is none (`error`). */
type RecordState<E extends AnyEntity> = {
  readonly record: RecordOf<E> | undefined;
  readonly isPending: boolean;
  readonly error: unknown;
};

/** A record of an entity, loaded and cached, loaded again after a change of it or of what is related to it. */
function useRecord<E extends AnyEntity>(entity: E, id: string): RecordState<E> {
  const data = useDataProvider();
  const query = useQuery({
    queryKey: recordKey(entity, id),
    queryFn: ({ signal }) => data.get(entity, id, signal),
    staleTime: STALE_TIME,
    retry: false,
  });

  return { record: query.data, isPending: query.isPending, error: query.error };
}

/** Records of an entity as they load. */
type ListState<E extends AnyEntity> = {
  readonly records: readonly RecordOf<E>[];
  readonly total: number;
  readonly isPending: boolean;
  readonly error: unknown;
};

/** The records of an entity a query finds, loaded and cached like `useRecord`. */
function useList<E extends AnyEntity>(entity: E, query: FindQuery<E> = {}): ListState<E> {
  const data = useDataProvider();
  const result = useQuery({
    queryKey: findKey(entity, query),
    queryFn: ({ signal }) => data.find(entity, query, signal),
    staleTime: STALE_TIME,
  });

  return {
    records: result.data?.records ?? [],
    total: result.data?.total ?? 0,
    isPending: result.isPending,
    error: result.error,
  };
}

/**
 * Data of the app's own (several lists, a summary), loaded and cached under its key, loaded again after a change of
 * an entity it depends on (`dependsOn`).
 */
function useData<T>(
  key: readonly unknown[],
  load: (data: DataProvider, signal: AbortSignal) => Promise<T>,
  dependsOn: readonly AnyEntity[],
): { readonly data: T | undefined; readonly isPending: boolean; readonly error: unknown } {
  const data = useDataProvider();
  const query = useQuery({
    queryKey: ownKey(dependsOn, key),
    queryFn: ({ signal }) => load(data, signal),
    staleTime: STALE_TIME,
  });

  return { data: query.data, isPending: query.isPending, error: query.error };
}

/** The changes of the data, each followed by a refresh of what depends on it. */
type DataChanges = {
  create<E extends AnyEntity>(entity: E, values: NewValuesOf<E['fields']>): Promise<RecordOf<E>>;
  update<E extends AnyEntity>(
    entity: E,
    id: string,
    values: ValuesOf<E['fields']>,
    version: string,
  ): Promise<RecordOf<E>>;
  remove(entity: AnyEntity, ids: readonly string[]): Promise<void>;
  move(entity: AnyEntity, id: string, to: MovePosition): Promise<void>;
  run<A extends AnyAction>(action: A, ids: readonly string[], params: ParamsOf<A>): Promise<void>;
  /** Loads again what depends on the entities. */
  refresh(entities: readonly AnyEntity[]): Promise<void>;
};

/** The data provider's changes, each followed by a refresh of the entities it touches and of those related to them. */
function useChanges(): DataChanges {
  const data = useDataProvider();
  const client = useQueryClient();
  const { app } = useKit();

  const refresh = useCallback((entities: readonly AnyEntity[]) => invalidate(client, app, entities), [client, app]);

  return useMemo(
    () => ({
      create: async (entity, values) => {
        const record = await data.create(entity, values);

        await refresh([entity]);

        return record;
      },
      update: async (entity, id, values, version) => {
        const record = await data.update(entity, id, values, version);

        await refresh([entity]);

        return record;
      },
      remove: async (entity, ids) => {
        await data.remove(entity, ids);
        await refresh([entity]);
      },
      move: async (entity, id, to) => {
        await data.move(entity, id, to);
        await refresh([entity]);
      },
      run: async (action, ids, params) => {
        await data.run(action, ids, params);
        await refresh(action.changes);
      },
      refresh,
    }),
    [data, refresh],
  );
}

// The queries of the entities, of the entities their relations point to (their counts, their computed values), of
// those that point to them (their titles), and the app's own data that depends on any of them.
async function invalidate(client: QueryClient, app: AppSpec | undefined, entities: readonly AnyEntity[]) {
  const names = new Set<string>();

  for (const entity of entities) {
    names.add(entity.name);

    for (const field of Object.values(entity.fields)) {
      const target = field.target?.();

      if (target !== undefined) {
        names.add(target.name);
      }
    }

    if (app !== undefined) {
      relationsTo(app.domain, entity).forEach((relation) => names.add(relation.entity.name));
    }
  }

  await client.invalidateQueries({
    predicate: (query) => {
      const [root, name, ...rest] = query.queryKey;

      return root === ROOT
        && (names.has(String(name)) || (name === 'own' && rest.some((part) => names.has(String(part)))));
    },
  });
}
