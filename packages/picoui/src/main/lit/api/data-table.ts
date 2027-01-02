import type { TableController as ElementTableController } from '../../index.js';
import type {
  ColumnEditorOf,
  ColumnGroupOf,
  EditFieldOf,
  LabeledFilterOf,
  TableColumnOf,
  TableColumnsOf,
  TableControllerOptionsOf,
  TableFilterOf,
  TableFiltersOf,
  TextContentOf,
} from '../../wrappers/api/index.js';
import type { LitContent } from './content.js';

export type {
  ColumnEditor,
  ColumnGroup,
  EditField,
  LabeledFilter,
  TableColumn,
  TableColumns,
  TableController,
  TableControllerOptions,
  TableControllerUpdate,
  TableFilter,
  TableFilters,
  TextContent,
};

/**
 * A text or content of the app's own: fixed, or a function, called again when the language changes.
 */
type TextContent = TextContentOf<LitContent>;

/**
 * A filter: one of the library's, or the app's own, a function that gives its control. It is called
 * when the filters open, and again when its value changes from outside (Reset, Clear, a saved
 * filter): not for its own `onChange`, so its control keeps its state and its focus.
 */
type TableFilter = TableFilterOf<LitContent>;

/** A filter with a label of its own, in place of the header of the column of its key. */
type LabeledFilter = LabeledFilterOf<LitContent>;

/** The filters of a table by their keys in `RowQuery.filters`, in the order they are shown. */
type TableFilters = TableFiltersOf<LitContent>;

/**
 * The editor of a field of the edit form: one of the library's, or the app's own, a function that
 * gives its control. It is called once when the form opens; the control keeps its own state and
 * reports with `change`.
 */
type ColumnEditor<Row> = ColumnEditorOf<LitContent, Row>;

/** A field of the edit form that is no column (e.g. notes). */
type EditField<Row> = EditFieldOf<LitContent, Row>;

/** A column of the table. */
type TableColumn<Row> = TableColumnOf<LitContent, Row>;

/** A header over several columns. */
type ColumnGroup<Row> = ColumnGroupOf<LitContent, Row>;

/** The columns of a table, with their groups. */
type TableColumns<Row> = TableColumnsOf<LitContent, Row>;

/**
 * Everything of a table that depends on its rows' type: what `createDataTableController()` takes,
 * with Lit content.
 */
type TableControllerOptions<Row> = TableControllerOptionsOf<LitContent, Row>;

/**
 * What `update()` of a controller takes: any of its options, except those that count only at the
 * start (`defaultSort`, `defaultFilters`, `defaultPage`,
 * `defaultSearch`) and the rows' identity (`rowKey`).
 */
type TableControllerUpdate<Row> = Partial<
  Omit<TableControllerOptions<Row>, 'rowKey' | 'defaultSort' | 'defaultFilters' | 'defaultPage' | 'defaultSearch'>
>;

/**
 * A table's parts and its remote control: set as the element's `controller`
 * (`<ui-data-table .controller=${…}>`); `update()` takes Lit content.
 */
type TableController<Row> = Omit<ElementTableController<Row>, 'update'> & {
  /**
   * Other parts for the table: the given ones replace the ones it has, an `undefined` one changes
   * nothing. Nothing is reset and nothing is loaded again: call `reload()` for the rows of a new
   * `source`.
   */
  update(options: TableControllerUpdate<Row>): void;
};
