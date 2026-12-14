import type {
  DataTableProps as BaseTableProps,
  TableController,
  TableControllerOptions,
} from '../../../../../main/react/index.js';

export type { DataTableProps };

/**
 * The props of the kit's `DataTable`: what the table is about (the controller's options: `source`, `columns`,
 * `filters`, `actions`, …) and how it looks (the component's settings) in one, and optionally its remote control
 * (`useDataTableController()`).
 */
type DataTableProps<Row> = TableControllerOptions<Row> & Omit<BaseTableProps<Row>, 'controller'> & {
  controller?: TableController<Row>;
};
