import type {
  AnyTableController,
  TableController,
  TableControllerOptions,
  TableControllerUpdate,
} from '../../api/elements/data-table/data-table.js';
import type { TableModel } from './state/table-model.js';

export type { ControllerLink };
export { createDataTableController, linkOf };

// What a controller and the element it is set on share. Not part of the controller object: that has only its methods.
type ControllerLink<Row> = {
  // Replaced by `update()`: read when used, never kept.
  options: TableControllerOptions<Row>;
  // The element the controller is set on (one at a time), and that element's model while it is connected.
  element: Element | undefined;
  model: TableModel<Row> | undefined;
  readonly selectionListeners: Set<(rows: readonly Row[]) => void>;
};

const noRows: readonly never[] = [];

const links = new WeakMap<object, ControllerLink<never>>();

/**
 * A data table's parts (its source, columns, filters, actions, …) and its remote control (`reload()`, `editRow()`,
 * the selected rows): set it as the element's `controller`. The row type is given once, here.
 *
 * ```ts
 * const controller = createDataTableController<User>({ source: loadUsers, columns: [{ key: 'name' }] });
 *
 * table.controller = controller;
 * ```
 */
function createDataTableController<Row>(options: TableControllerOptions<Row>): TableController<Row> {
  const link: ControllerLink<Row> = { options, element: undefined, model: undefined, selectionListeners: new Set() };

  const controller: TableController<Row> = {
    reload: () => link.model?.reload(),
    clearRowSelection: () => link.model?.selection.clear(),
    getSelectedRows: () => link.model?.selection.selectedRows ?? noRows,
    editRow: (row) => link.model?.edit.editRow(row),
    addRow: (template) => link.model?.edit.addRow(template),

    onSelectionChange: (listener) => {
      link.selectionListeners.add(listener);

      return () => link.selectionListeners.delete(listener);
    },

    update: (changes) => {
      const previous = link.options;

      link.options = { ...previous, ...withoutUndefined(changes) };
      link.model?.optionsChanged(previous);
    },
  };

  links.set(controller, link as unknown as ControllerLink<never>);

  return controller;
}

// The given options only: an `undefined` one must not hide the one the table has.
function withoutUndefined<Row>(changes: TableControllerUpdate<Row>): TableControllerUpdate<Row> {
  return Object.fromEntries(Object.entries(changes).filter(([, value]) => value !== undefined));
}

// The link of a controller; anything else is a `TypeError`.
function linkOf(controller: AnyTableController): ControllerLink<unknown> {
  const link = links.get(controller);

  if (link === undefined) {
    throw new TypeError('The controller of a data table must be made with createDataTableController().');
  }

  return link as unknown as ControllerLink<unknown>;
}
