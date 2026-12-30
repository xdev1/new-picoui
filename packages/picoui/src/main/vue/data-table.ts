import type { MaybeRefOrGetter, Prop, PropType, ShallowRef, Slot, VNode } from 'vue';
import { computed, defineComponent, h, onBeforeUnmount, onScopeDispose, shallowRef, toRaw, toValue, watch } from 'vue';

import type { SlotMap } from '../components/data-table/slot-channel.js';
import { slotsOf, slottedContent, watchSlots } from '../components/data-table/slot-channel.js';
import { addContentRenderer } from '../components/shared/app-content.js';
import { createRegistry } from '../components/shared/registry.js';
import type { AnyTableController, TableControllerOptions as ElementTableControllerOptions } from '../index.js';
import { createDataTableController, DataTableElement } from '../index.js';
import { createPlacePortals } from '../wrappers/place-portals.js';
import { changedOptions, createOptionsConverter } from '../wrappers/table-options.js';
import { syncTableProps, tableDefaults } from '../wrappers/table-sync.js';
import type {
  DataTableComponent,
  TableColumn,
  TableController,
  TableControllerOptions,
  VueContent,
} from './api/index.js';
import { RenderContent } from './content.js';
import { PlacePortalsContent, vueRenderer } from './place-portals.js';
import { plain } from './plain.js';
import { useProviderAssignment } from './provider.js';

export { DataTable, useDataTableController, useDataTableSelection };

// The slot of a column's cells: `cell-` and the column's key.
const CELL_SLOT = 'cell-';

// A cell whose content is a slot of the component `DataTable`.
class SlotCell {
  readonly name: string;

  readonly row: unknown;

  constructor(name: string, row: unknown) {
    this.name = name;
    this.row = row;
  }
}

// Tells a controller of `useDataTableController()` the cell slots its table has.
const cellSlotSetters = new WeakMap<object, (names: readonly string[]) => void>();

addContentRenderer(vueRenderer);

const tagOf = createRegistry('data-table', () => class extends DataTableElement {});

/**
 * The controller of a data table: its parts (the source, the columns, the filters, the actions, …) and its remote
 * control (`reload()`, `editRow()`, the selected rows). Parts that change are given by a function: when the reactive
 * state it reads changes, the parts that are another value replace the table's.
 *
 * ```ts
 * const controller = useDataTableController<User>(() => ({ source: users.value, columns: [{ key: 'name' }] }));
 * ```
 */
function useDataTableController<Row>(options: MaybeRefOrGetter<TableControllerOptions<Row>>): TableController<Row> {
  const read = () =>
    Object.fromEntries(
      Object.entries(toValue(options)).map(([key, part]) => [key, plain(part)]),
    ) as TableControllerOptions<Row>;

  let applied = read();
  let cellSlots: readonly string[] = [];

  const columnOf = (column: TableColumn<Row>): TableColumn<Row> => {
    const name = CELL_SLOT + column.key;

    return cellSlots.includes(name)
      ? { ...column, render: (row) => new SlotCell(name, row) as unknown as VueContent }
      : column;
  };

  // A cell's slot wins over its column's `render`.
  const withCellSlots = (parts: Partial<TableControllerOptions<Row>>): Partial<TableControllerOptions<Row>> =>
    parts.columns === undefined ? parts : {
      ...parts,
      columns: parts.columns.map((entry) =>
        'columns' in entry ? { ...entry, columns: entry.columns.map(columnOf) } : columnOf(entry)
      ),
    };

  // What a function of the app renders is called again by Vue when the reactive state it reads changes.
  const convert = createOptionsConverter<VueContent, Row>(
    applied.rowKey ?? ('id' as keyof Row & string),
    (name, content, render) =>
      slottedContent(name, (content as unknown) instanceof SlotCell ? content : (render ?? content)),
  );

  const controller = createDataTableController<Row>(convert(applied) as ElementTableControllerOptions<Row>);

  // At once: a `reload()` right after a change of the state loads from the new source.
  watch(read, (now) => {
    const changes = changedOptions(applied, now);

    applied = now;

    if (changes !== undefined) {
      controller.update(convert(withCellSlots(changes)));
    }
  }, { flush: 'sync' });

  cellSlotSetters.set(controller, (names) => {
    if (names.join() !== cellSlots.join()) {
      cellSlots = names;
      controller.update(convert(withCellSlots({ columns: applied.columns })));
    }
  });

  return controller;
}

/**
 * The selected rows of a data table, as a ref that follows the selection. In the order they were selected; none
 * while the controller has no table.
 *
 * ```ts
 * const controller = useDataTableController<User>({ source: loadUsers, columns: [{ key: 'name' }], actions });
 * const selected = useDataTableSelection(controller);
 * ```
 */
function useDataTableSelection<Row>(controller: TableController<Row>): Readonly<ShallowRef<readonly Row[]>> {
  const selected = shallowRef<readonly Row[]>(controller.getSelectedRows());

  onScopeDispose(controller.onSelectionChange((rows) => {
    selected.value = rows;
  }));

  return selected;
}

// A cell of a slot: its own component, so the reactive state the slot reads renders only this cell again.
const SlotCellContent = defineComponent({
  name: 'SlotCellContent',
  props: {
    render: { type: Function as PropType<Slot | undefined>, default: undefined },
    row: { type: null as unknown as PropType<unknown>, required: true },
  },
  setup(props) {
    return () => props.render?.({ row: props.row });
  },
});

// Not set: `undefined`, else Vue makes a boolean that is not given `false`.
const tableProps: Record<string, Prop<unknown>> = {
  ...Object.fromEntries(
    Object.entries(tableDefaults).map(([key, value]) => [key, { type: typeOf(value), default: undefined }]),
  ),
  pageSizeOptions: { type: Array, default: undefined },
  savedFilters: { type: Object, default: undefined },
};

function typeOf(value: unknown): StringConstructor | NumberConstructor | BooleanConstructor {
  return typeof value === 'number' ? Number : typeof value === 'boolean' ? Boolean : String;
}

/**
 * The Vue component of the data table (`DataTableElement`). What the app's functions render (a cell, a row's details,
 * a filter's control, …) is rendered by Vue, as children of the element in its slots: it keeps its state from render
 * to render, and what the app provides reaches it. A slot `cell-<key>` renders the cells of a column, in place of its
 * `render`.
 */
const DataTable = defineComponent({
  name: 'DataTable',
  props: {
    ...tableProps,
    controller: { type: Object as PropType<AnyTableController>, required: true },
  } as Record<string, Prop<unknown>>,
  setup(props: Readonly<Record<string, unknown>>, { slots: ownSlots }) {
    let element: DataTableElement | null = null;
    const assignProvider = useProviderAssignment();

    // The slots the table has for the app's content.
    const slots = shallowRef<SlotMap>(new Map());
    const portals = createPlacePortals<VNode>();
    const values = Object.keys(tableProps).map((key) => [key, computed(() => plain(props[key]))] as const);

    onBeforeUnmount(() => {
      element?.[watchSlots](null);

      // The controller serves this table while it is mounted.
      if (element !== null) {
        element.controller = null;
      }
    });

    return () => {
      const given = Object.fromEntries(values.map(([key, value]) => [key, value.value]));
      const controller = toRaw(props['controller']) as AnyTableController;

      const sync = ({ el }: VNode) => {
        const table = el as DataTableElement;

        assignProvider(table);
        vueRenderer.register(table, portals);

        if (element === null) {
          element = table;
          table[watchSlots](() => (slots.value = table[slotsOf]()));
        }

        syncTableProps(table, given);
        cellSlotSetters.get(controller)?.(Object.keys(ownSlots).filter((name) => name.startsWith(CELL_SLOT)));

        if (table.controller !== controller) {
          table.controller = controller;
        }
      };

      // The app's content, each in its slot; a place's label beside it, hidden, with the id the content refers to.
      const contents = [...slots.value].map(([name, { value, label }]) =>
        h('span', { key: name, slot: name }, [
          label === undefined ? null : h('span', { id: label.id, hidden: true }, label.text),
          value instanceof SlotCell
            ? h(SlotCellContent, { render: ownSlots[value.name], row: value.row })
            : h(RenderContent, { content: value as VueContent }),
        ])
      );

      return h(tagOf(), { onVnodeBeforeMount: sync, onVnodeBeforeUpdate: sync }, [
        ...contents,
        h(PlacePortalsContent, { key: 'places', portals }),
      ]);
    };
  },
}) as unknown as DataTableComponent;
