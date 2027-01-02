import type { OptionalValues } from '../../common/optional-values.js';
import type { TableActions } from './actions.js';
import type { EditField, TableColumns, TableFilters } from './columns.js';
import type { TableContent, TextContent } from './content.js';
import type { FilterValue, GroupBy, RowGroup, RowSource, SortDirection } from './query.js';
import type { CreateRow, ReorderRows, SaveRow } from './rows.js';

export type { AnyTableController, TableController, TableControllerOptions, TableControllerUpdate };

/**
 * Everything of a table that depends on its rows' type: what `createDataTableController()` takes.
 */
type TableControllerOptions<Row> = {
  /** Loads a page of rows: the table itself never sorts, filters or pages. */
  source: RowSource<Row>;
  /** The row's field that is its key (default `'id'`). */
  rowKey?: keyof Row & string | undefined;
  columns: TableColumns<Row>;
  /** An i18n key prefix for the headers of columns without one (`'people.columns'`). */
  labels?: string | undefined;
  filters?: TableFilters | undefined;
  actions?: TableActions<Row> | undefined;
  /**
   * The details of a row, shown below it; nothing (`null`, `undefined`, `''`) for a row without.
   */
  renderDetail?: ((row: Row) => TableContent | null | undefined) | undefined;
  /** Groups the rows of the page: a row's field, or a function. */
  groupBy?: GroupBy<Row> | undefined;
  /** The content of a group's header, in place of its key and count. */
  renderGroup?: ((group: RowGroup<Row>) => TableContent) | undefined;
  /** The user moves rows; the app saves the new order. Turns column sorting off. */
  reorder?: ReorderRows<Row> | undefined;
  /** Saves an edited row (`editRow()`). */
  saveRow?: SaveRow<Row> | undefined;
  /** Creates a new row (`addRow()`). */
  createRow?: CreateRow<Row> | undefined;
  /** Fields of the edit form that are no columns. */
  editFields?: readonly EditField<Row>[] | undefined;
  defaultSort?: { key: keyof Row & string; direction: SortDirection } | undefined;
  defaultFilters?: Record<string, FilterValue> | undefined;
  /**
   * The page the table starts on (default `1`), e.g. of an address; past the last one: the last.
   */
  defaultPage?: number | undefined;
  /** The search the table starts with, also shown in the search field. */
  defaultSearch?: string | undefined;
  title?: TextContent | undefined;
  subtitle?: TextContent | undefined;
  /** What an empty table shows, in place of the library's text. */
  empty?: TextContent | undefined;
};

/**
 * A table's parts and its remote control: set as the element's `controller`. It serves one element
 * at a time; without one, the calls do nothing.
 */
type TableController<Row> = {
  /** Loads the current page again, with the same query; the selection is cleared. */
  reload: () => void;
  clearRowSelection: () => void;
  /** The selected rows, in the order they were selected. */
  getSelectedRows: () => readonly Row[];
  /** Opens the edit form of a row of the page (needs `saveRow`). */
  editRow(row: Row): void;
  /** Opens the form of a new row with these start values (needs `createRow`). */
  addRow(template: Row): void;
  /** Reports each change of the selection; returns the function that ends the subscription. */
  onSelectionChange(listener: (rows: readonly Row[]) => void): () => void;
  /**
   * Other parts for the table (new columns, actions, filters, a new source, …): the given ones
   * replace the ones it has, an `undefined` one changes nothing. Nothing is reset and nothing is
   * loaded again: the page, the sort, the selection, the hidden columns and the filters stay (a
   * filter that is no longer defined goes, with a new load). A new `source` is asked from the next
   * load on: call `reload()` for its rows.
   */
  update(options: TableControllerUpdate<Row>): void;
};

/**
 * What `update()` of a controller takes: any of its options, except those that count only at the
 * start (`defaultSort`, `defaultFilters`, `defaultPage`,
 * `defaultSearch`) and the rows' identity (`rowKey`).
 */
type TableControllerUpdate<Row> = OptionalValues<
  Omit<TableControllerOptions<Row>, 'rowKey' | 'defaultSort' | 'defaultFilters' | 'defaultPage' | 'defaultSearch'>
>;

/**
 * A controller of any row type, as the element has it (`controller`): the element does not know the
 * rows' type, so only what needs none. Only what `createDataTableController()` made is one.
 */
type AnyTableController = Pick<TableController<unknown>, 'reload' | 'clearRowSelection'>;
