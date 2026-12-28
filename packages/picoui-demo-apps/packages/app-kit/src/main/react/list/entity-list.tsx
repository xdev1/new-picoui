import type { ReactElement, ReactNode } from 'react';
import { useState } from 'react';

import { DataTable, useDataTableController } from 'picoui/react';

import type { AnyEntity } from '../../api/index.js';
import type { EntityListOptions, EntityListState } from '../../list/entity-list.js';
import { createEntityList, listOptionsOf } from '../../list/entity-list.js';
import type { RecordRow } from '../../list/row-source.js';
import type { EntityListIn } from '../../shared/typed-views.js';
import { useWatch } from '../data/queries.js';
import { useViewKit } from '../shared/use-view-kit.js';

export type { EntityListProps };
export { EntityList, RecordList };

/** The entity, and what of its list is not the kit's choice; the paths are the entity's. */
type EntityListProps<E extends AnyEntity = AnyEntity> = EntityListIn<E, ReactNode>;

/**
 * An entity's records as picoui's data table: the columns by their fields' types (a relation as links, a choice's
 * badges, dates in the language's format), with a filter each, sorted, filtered and searched by the backend, with "New", "Open", "Edit",
 * "Delete" and the entity's actions; a link's "Add" and "Remove", a file entity's "Upload" and "Download". Loads again
 * after a change of its entity or of one related to it. Records of one parent with an order of their own are dragged to
 * their places, in the groups of `group` too.
 *
 * ```tsx
 * <EntityList entity={meeting} />
 * <EntityList entity={meeting} columns={['start', 'title']} sort={{ start: 'desc' }} filters={['start', 'board']} />
 * ```
 */
function EntityList<E extends AnyEntity>(props: EntityListProps<E>): ReactElement | null {
  return <RecordList {...listOptionsOf(props)} />;
}

/** The same, as the kit's own views describe it. */
function RecordList(props: EntityListOptions<ReactNode>) {
  const kit = useViewKit();
  const [list] = useState(() => createEntityList(kit, props));

  list.update(kit, props);

  const { kind, ...parts } = useWatch(list);

  // With the first group, and without the last one, it is another table.
  return kind === 'loading' ? null : <ListTable key={kind} {...parts} />;
}

type ListTableProps = Pick<EntityListState<ReactNode>, 'table' | 'settings'>;

function ListTable({ table, settings }: ListTableProps) {
  const controller = useDataTableController<RecordRow>(table);

  return (
    <div className="app-kit__table">
      <DataTable controller={controller} {...settings} />
    </div>
  );
}
