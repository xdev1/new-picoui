import { useState } from 'react';

import type { TableController } from '../../../../main/react/index.js';

export { bindTableHandle, useDataTableController };

// The table a handle serves at the moment; no entry of the kit exports the symbol.
const target = Symbol('target');

type TableHandle<Row> = TableController<Row> & { [target]: TableController<Row> | null };

/**
 * A table's remote control for the component that renders the `DataTable` (its `controller`): `reload()`, `editRow()`,
 * `addRow()`, the selected rows. The same object for the component's life; without a table, the calls do nothing.
 */
function useDataTableController<Row>(): TableController<Row> {
  return useState(createHandle<Row>)[0];
}

function createHandle<Row>(): TableHandle<Row> {
  const handle: TableHandle<Row> = {
    [target]: null,
    reload: () => handle[target]?.reload(),
    clearRowSelection: () => handle[target]?.clearRowSelection(),
    getSelectedRows: () => handle[target]?.getSelectedRows() ?? [],
    editRow: (row) => handle[target]?.editRow(row),
    addRow: (template) => handle[target]?.addRow(template),
    onSelectionChange: (listener) => handle[target]?.onSelectionChange(listener) ?? (() => {}),
  };

  return handle;
}

// The table of a handle: `DataTable` binds its own while it is mounted.
function bindTableHandle<Row>(handle: TableController<Row>, table: TableController<Row> | null): void {
  (handle as TableHandle<Row>)[target] = table;
}
