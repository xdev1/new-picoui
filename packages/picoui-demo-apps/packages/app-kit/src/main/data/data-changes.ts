import type {
  AnyAction,
  AnyEntity,
  DataProvider,
  MovePosition,
  NewValuesOf,
  ParamsOf,
  RecordOf,
  ValuesOf,
} from '../api/index.js';
import type { DataCache } from './data-cache.js';

export type { DataChanges };
export { changesOf };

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
function changesOf(data: DataProvider, { refresh }: DataCache): DataChanges {
  return {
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
  };
}
