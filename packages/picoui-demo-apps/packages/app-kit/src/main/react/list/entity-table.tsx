import type { AnyEntity } from 'domain-spec';
import type { ReactElement, ReactNode } from 'react';

import type { EntityListOptions } from '../../list/entity-list.js';
import type { ListSortOption } from '../../shared/views.js';
import { sortOf } from '../../shared/views.js';
import type { EntityTableProps, TableColumnView } from '../api/index.js';
import { RecordList } from './entity-list.js';

export { EntityTable };

/**
 * An entity's records as picoui's data table, its columns named with their headings: sorted, filtered and searched by
 * the backend, loaded again after a change. It opens, edits and creates nothing itself
 * (`onOpen`, `onEdit`, `onNew`); with `removable` it deletes the selected ones.
 *
 * ```tsx
 * <EntityTable
 *   entity={meeting}
 *   columns={{ start: t('start'), title: t('title') }}
 *   onOpen={(each) => navigateTo(meeting, each.id)}
 * />
 * ```
 */
function EntityTable<E extends AnyEntity>(props: EntityTableProps<E>): ReactElement | null {
  const { columns, sort, onOpen, onEdit, onNew, removable, actions, rowActions, group, ...options } = props;
  const entries = Object.entries(columns as Readonly<Record<string, TableColumnView<E>>>)
    .map(([path, view]) => ({ path, ...(typeof view === 'string' ? { label: view } : view) }));

  // Untyped below: the paths and the records are the entity's.
  const list = {
    ...options,
    columns: entries.map(({ path, render }) => (render === undefined ? path : { field: path, render })),
    hidden: entries.flatMap(({ path, hidden }) => (hidden === true ? [path] : [])),
    headings: Object.fromEntries(entries.map(({ path, label }) => [path, label])),
    sort: sortOf(sort as ListSortOption | undefined),
    group: group?.by,
    sum: group?.sum,
    buttons: { onNew, onOpen, onEdit, removable, actions, rowActions },
  } as unknown as EntityListOptions<ReactNode>;

  return <RecordList {...list} />;
}
