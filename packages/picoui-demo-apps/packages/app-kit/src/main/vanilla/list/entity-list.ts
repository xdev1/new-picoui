import type { DataTableElement, TableController, TableControllerOptions } from 'picoui';
import { createDataTableController } from 'picoui';

import type { EntityListModel, EntityListOptions, EntityListState } from '../../list/entity-list.js';
import { createEntityList } from '../../list/entity-list.js';
import type { RecordRow } from '../../list/row-source.js';
import type { ViewKit } from '../../shared/view-kit.js';
import type { Shown } from '../shared/content.js';
import { nodeOf } from '../shared/content.js';
import { elementOf, tags } from '../shared/elements.js';
import { defineView } from '../shared/view.js';

export { listView };

type EntityListProps = { readonly kit: ViewKit<Shown>; readonly options: EntityListOptions<Shown> };

type State = EntityListState<Shown>;

/** An entity's records as picoui's data table (see `createEntityList()`). */
const listView = defineView<EntityListProps>('list', (element) => {
  let model: EntityListModel<Shown> | undefined;
  let unfollow: (() => void) | undefined;
  let shown: { state: State; table: DataTableElement; controller: TableController<RecordRow> } | undefined;

  element.classList.add('app-kit__table');

  const draw = () => {
    const state = model?.state();

    if (state === undefined || state === shown?.state) {
      return;
    }

    if (state.kind === 'loading') {
      element.replaceChildren();
      shown = undefined;

      return;
    }

    // With the first group, and without the last one, it is another table.
    if (shown === undefined || shown.state.kind !== state.kind) {
      const controller = createDataTableController<RecordRow>(optionsOf(state.table));
      const table = elementOf<DataTableElement>(tags.dataTable, { ...state.settings, controller });

      shown = { state, table, controller };
      element.replaceChildren(table);

      return;
    }

    // Only what changed: what the user chose meanwhile (the page's size) stays.
    shown.controller.update(optionsOf(changedOf(shown.state.table, state.table)));
    Object.assign(shown.table, changedOf(shown.state.settings, state.settings));
    shown.state = state;
  };

  return {
    show: ({ kit, options }) => {
      if (model === undefined) {
        model = createEntityList(kit, options);
      } else {
        model.update(kit, options);
      }

      unfollow ??= model.subscribe(draw);
      draw();
    },
    end: () => {
      unfollow?.();
      unfollow = undefined;
    },
  };
});

const changedOf = <T extends object>(before: T, now: T): Partial<T> =>
  Object.fromEntries(
    Object.entries(now).filter(([key, value]) => value !== before[key as keyof T]),
  ) as Partial<T>;

// The table's parts as picoui's controller takes them: what the app shows as a text or a node.
function optionsOf<T extends Partial<State['table']>>(
  table: T,
): T extends State['table'] ? TableControllerOptions<RecordRow> : Partial<TableControllerOptions<RecordRow>>;
function optionsOf(table: Partial<State['table']>): Partial<TableControllerOptions<RecordRow>> {
  const { columns, renderDetail, renderGroup, ...others } = table;

  return {
    ...others,
    ...(columns === undefined
      ? {}
      : { columns: columns.map((column) => ({ ...column, render: (row: RecordRow) => nodeOf(column.render(row)) })) }),
    ...(renderGroup === undefined ? {} : { renderGroup: (group) => nodeOf(renderGroup(group)) }),
    ...(renderDetail === undefined ? {} : {
      renderDetail: (row) => {
        const detail = renderDetail(row);

        return detail === null ? null : nodeOf(detail);
      },
    }),
  };
}
