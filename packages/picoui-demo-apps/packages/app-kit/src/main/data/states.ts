import type { AnyEntity, FindResult, RecordOf } from '../api/index.js';
import type { DataState } from './data-cache.js';

export type { ListState, RecordState };
export { listState, recordState };

/** A record as it loads: `undefined` while it loads, and when there is none (`error`). */
type RecordState<E extends AnyEntity> = {
  readonly record: RecordOf<E> | undefined;
  readonly isPending: boolean;
  readonly error: unknown;
};

/** Records of an entity as they load. */
type ListState<E extends AnyEntity> = {
  readonly records: readonly RecordOf<E>[];
  readonly total: number;
  readonly isPending: boolean;
  readonly error: unknown;
};

const recordState = <E extends AnyEntity>(
  { data: record, isPending, error }: DataState<RecordOf<E>>,
): RecordState<E> => ({ record, isPending, error });

const listState = <E extends AnyEntity>(
  { data: found, isPending, error }: DataState<FindResult<E>>,
): ListState<E> => ({ records: found?.records ?? [], total: found?.total ?? 0, isPending, error });
