import type { AllowedComponentProps, ComponentPublicInstance, VNode, VNodeProps } from 'vue';

import type {
  TableController as ElementTableController,
  FooterMode,
  PagerPosition,
  RowActionLook,
  SavedFilters,
  SelectionAppearance,
  TableDensity,
  TableFilterPlacement,
  TableLayout,
} from '../../index.js';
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
import type { VueContent } from './content.js';

export type {
  ColumnEditor,
  ColumnGroup,
  DataTableComponent,
  DataTableProps,
  EditField,
  LabeledFilter,
  TableColumn,
  TableColumns,
  TableController,
  TableControllerOptions,
  TableFilter,
  TableFilters,
  TextContent,
};

/**
 * A text or content of the app's own: fixed, or a function, called again when the language changes.
 */
type TextContent = TextContentOf<VueContent>;

/**
 * A filter: one of the library's, or the app's own, a function that gives its control. It is called
 * when the filters open, and again when its value changes from outside (Reset, Clear, a saved
 * filter): not for its own `onChange`, so its control keeps its state and its focus; each call's
 * control is mounted anew.
 */
type TableFilter = TableFilterOf<VueContent>;

/** A filter with a label of its own, in place of the header of the column of its key. */
type LabeledFilter = LabeledFilterOf<VueContent>;

/** The filters of a table by their keys in `RowQuery.filters`, in the order they are shown. */
type TableFilters = TableFiltersOf<VueContent>;

/**
 * The editor of a field of the edit form: one of the library's, or the app's own, a function that
 * gives its control. It is called once when the form opens; the control keeps its own state and
 * reports with `change`.
 */
type ColumnEditor<Row> = ColumnEditorOf<VueContent, Row>;

/** A field of the edit form that is no column (e.g. notes). */
type EditField<Row> = EditFieldOf<VueContent, Row>;

/** A column of the table. */
type TableColumn<Row> = TableColumnOf<VueContent, Row>;

/** A header over several columns. */
type ColumnGroup<Row> = ColumnGroupOf<VueContent, Row>;

/** The columns of a table, with their groups. */
type TableColumns<Row> = TableColumnsOf<VueContent, Row>;

/**
 * Everything of a table that depends on its rows' type: what `useDataTableController()` takes. A
 * part that is another value than before replaces the table's (nothing is reset or loaded again:
 * see the controller's `update()` of the main entry); `rowKey`, `defaultSort` and `defaultFilters`
 * count only at the start, and a part left out later stays as it was.
 */
type TableControllerOptions<Row> = TableControllerOptionsOf<VueContent, Row>;

/**
 * A table's remote control: what `useDataTableController()` returns, given to `DataTable` as its
 * `controller`. It serves one table at a time; without one, the calls do nothing. Its parts are the
 * composable's options.
 */
type TableController<Row> = Omit<ElementTableController<Row>, 'update'>;

/** The props of `DataTable`; each but `controller` sets the element's property of the same name. */
type DataTableProps<Row> = {
  /** The table's parts and remote control (`useDataTableController()`). */
  controller: TableController<Row>;
  /** The rows' vertical padding: `normal` by default. */
  density?: TableDensity | undefined;
  /** The rows as a table or as cards: `auto` by default (cards in a narrow table). */
  layout?: TableLayout | undefined;
  footer?: FooterMode | undefined;
  pagerPosition?: PagerPosition | undefined;
  /**
   * Where the filters open: `auto` by default (`drawer`; `table` for a table in a modal dialog or
   * drawer), `drawer` (the dialogs' drawer), `dialog`, or `table` (a drawer over the table itself).
   */
  filterPlacement?: TableFilterPlacement | undefined;
  striped?: boolean | undefined;
  searchable?: boolean | undefined;
  reloadable?: boolean | undefined;
  showTotal?: boolean | undefined;
  selectableGroups?: boolean | undefined;
  rowActionLook?: RowActionLook | undefined;
  selectionAppearance?: SelectionAppearance | undefined;
  /** The rows of a page: 25 by default. */
  pageSize?: number | undefined;
  /** The page sizes the user chooses from; the library's without it. */
  pageSizeOptions?: readonly number[] | undefined;
  /**
   * Saved filters in the filter drawer: the list the app stores, and how to save, remove and share
   * one.
   */
  savedFilters?: SavedFilters | undefined;
};

/**
 * The component `DataTable`; its rows' type is the controller's. Its slots `cell-<key>`: the cells
 * of a column.
 */
type DataTableComponent = new<Row>(
  props: DataTableProps<Row> & VNodeProps & AllowedComponentProps,
) => Omit<ComponentPublicInstance, '$props' | '$slots'> & {
  $props: DataTableProps<Row> & VNodeProps & AllowedComponentProps;
  $slots: { [name: `cell-${string}`]: ((scope: { row: Row }) => VNode[]) | undefined };
};
