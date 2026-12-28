import type { FieldOption } from 'picoui';

import type { AnyEntity, DataProvider } from '../api/index.js';
import type { DataCache, Watch } from '../data/data-cache.js';
import { listQuery } from '../data/queries.js';
import { fieldAt } from '../shared/model.js';
import { recordTitle } from '../texts/labels.js';

export type { RelationOptions };
export { watchRelationOptions };

/** The options of the columns' relations, by the columns' paths. */
type RelationOptions = Readonly<Record<string, readonly FieldOption[]>>;

// So many records of another entity are a list to choose from, more are found by typing.
const LONG_RELATION = 50;

/**
 * The records of the columns' relations as options of their filters: only for those with few records. A relation is
 * not there while it loads, and when it has too many. The same object while the options stay the same: the table's
 * filters are made of it.
 */
function watchRelationOptions(
  cache: DataCache,
  data: DataProvider,
  entity: AnyEntity,
  columns: readonly string[],
): Watch<RelationOptions> {
  const relations = columns.flatMap((path) => {
    const field = fieldAt(entity, path);
    const target = field?.kind === 'belongsTo' ? field.target?.() : undefined;

    if (target === undefined) {
      return [];
    }

    const query = listQuery(data, target, {
      sort: [{ field: target.title, direction: 'asc' }],
      page: { offset: 0, limit: LONG_RELATION },
    });

    return [{ path, target, watch: cache.watch(query) }];
  });
  let options: RelationOptions = {};
  let text = '{}';

  return {
    state: () => {
      const next = Object.fromEntries(relations.flatMap(({ path, target, watch }) => {
        const found = watch.state().data;

        return found === undefined || found.total > LONG_RELATION
          ? []
          : [
            [path, found.records.map((record) => ({ value: record.id, label: recordTitle(target, record) }))] as const,
          ];
      }));
      const nextText = JSON.stringify(next);

      if (nextText !== text) {
        options = next;
        text = nextText;
      }

      return options;
    },
    subscribe: (listener) => {
      const ends = relations.map(({ watch }) => watch.subscribe(listener));

      return () => ends.forEach((end) => end());
    },
  };
}
