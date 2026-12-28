import { useMemo } from 'react';

import type { AnyEntity, RecordOf, WhereOf } from '../../api/index.js';
import { keyText } from '../../data/data-cache.js';
import type { OrderedPart } from '../../list/ordered-list.js';
import { watchOrdered } from '../../list/ordered-list.js';
import { useBackend, useWatch } from '../data/queries.js';
import { useKitTexts } from '../texts/use-kit-texts.js';

export type { GroupedRecords };
export { useOrderedList };

/** The records of an entity in their groups, each numbered by its place. */
type GroupedRecords<E extends AnyEntity> = readonly OrderedPart<RecordOf<E>>[];

type OrderedListOptions<E extends AnyEntity> = {
  /** The parent the records have their order in, by its field (`{ meeting: id }`). */
  readonly where: WhereOf<E>;
  /** The relation field whose records are the groups. */
  readonly group?: keyof E['fields'] & string;
};

/**
 * The records of one parent that have an order of their own, in their groups and numbered as a record page's tab shows
 * them (`related()`), for a view of the app's own; loaded again after each change, `undefined` while they load first.
 */
function useOrderedList<E extends AnyEntity>(
  entity: E,
  { where, group }: OrderedListOptions<E>,
): GroupedRecords<E> | undefined {
  const { data, cache } = useBackend();
  const texts = useKitTexts();
  const condition = keyText([where]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: the text stands for the condition.
  const watch = useMemo(
    () => watchOrdered(cache, data, texts, { entity, where, group, numbered: true }),
    [cache, data, texts, entity, condition, group],
  );

  return useWatch(watch) as GroupedRecords<E> | undefined;
}
