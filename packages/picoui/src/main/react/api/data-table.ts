import type { CSSProperties, ReactNode, Ref } from 'react';

import type {
  BuiltInColumnEditor,
  BuiltInFilter,
  DataTableElement,
  EditorProps,
  EditField as ElementEditField,
  TableColumn as ElementTableColumn,
  TableController as ElementTableController,
  TableControllerOptions as ElementTableControllerOptions,
  FilterProps,
  FooterMode,
  PagerPosition,
  RowActionLook,
  RowGroup,
  SavedFilters,
  SelectionAppearance,
  TableDensity,
  TableLayout,
  TableText,
} from '../../index.js';

export type {
  ColumnEditor,
  ColumnGroup,
  DataTableProps,
  EditField,
  LabeledFilter,
  TableColumn,
  TableColumns,
  TableContent,
  TableController,
  TableControllerOptions,
  TableFilter,
  TableFilters,
  TextContent,
};

/**
 * What the app renders into the table: anything React renders. A text or a number is the table's own text; anything
 * else is rendered by React at its place (a child of the table's element, in a slot).
 */
type TableContent = ReactNode;

/** A text or content of the app's own: fixed, or a function, called again when the language changes. */
type TextContent = string | (() => ReactNode);

/**
 * A filter: one of the library's, or the app's own, a function that gives its control. It is called when the filters
 * open, and again when its value changes from outside (Reset, Clear, a saved filter): not for its own `onChange`, so
 * its control keeps its state and its focus; each call's control is mounted anew.
 */
type TableFilter = BuiltInFilter | ((props: FilterProps) => ReactNode);

/** A filter with a label of its own, in place of the header of the column of its key. */
type LabeledFilter = { label: TableText; filter: TableFilter };

/** The filters of a table by their keys in `RowQuery.filters`, in the order they are shown. */
type TableFilters = Readonly<Record<string, TableFilter | LabeledFilter>>;

/**
 * The editor of a field of the edit form: one of the library's, or the app's own, a function that gives its control.
 * It is called once when the form opens; the control keeps its own state and reports with `change`.
 */
type ColumnEditor<Row> = BuiltInColumnEditor | ((props: EditorProps<Row>) => ReactNode);

/** A field of the edit form that is no column (e.g. notes). */
type EditField<Row> = Omit<ElementEditField<Row>, 'edit'> & { edit: ColumnEditor<Row> };

/** A column of the table. */
type TableColumn<Row> = Omit<ElementTableColumn<Row>, 'render' | 'edit'> & {
  /** A cell's content. Without it: the row's field as text. */
  render?: (row: Row) => ReactNode;
  /** Its editor in the edit form. */
  edit?: ColumnEditor<Row>;
};

/** A header over several columns. */
type ColumnGroup<Row> = {
  header: TableText;
  columns: readonly TableColumn<Row>[];
};

/** The columns of a table, with their groups. */
type TableColumns<Row> = readonly (TableColumn<Row> | ColumnGroup<Row>)[];

/**
 * Everything of a table that depends on its rows' type: what `useDataTableController()` takes, on every render. A
 * part that is another value than on the render before replaces the table's (nothing is reset or loaded again: see
 * the controller's `update()` of the main entry); `rowKey`, `defaultSort` and `defaultFilters` count only at the
 * start, and a part left out later stays as it was.
 */
type TableControllerOptions<Row> =
  & Omit<
    ElementTableControllerOptions<Row>,
    'columns' | 'filters' | 'renderDetail' | 'renderGroup' | 'editFields' | 'title' | 'subtitle' | 'empty'
  >
  & {
    columns: TableColumns<Row>;
    filters?: TableFilters;
    /** The details of a row, shown below it; nothing (`null`, `undefined`, `false`, `''`) for a row without. */
    renderDetail?: (row: Row) => ReactNode;
    /** The content of a group's header, in place of its key and count. */
    renderGroup?: (group: RowGroup<Row>) => ReactNode;
    /** Fields of the edit form that are no columns. */
    editFields?: readonly EditField<Row>[];
    title?: TextContent;
    subtitle?: TextContent;
    /** What an empty table shows, in place of the library's text. */
    empty?: TextContent;
  };

/**
 * A table's remote control: what `useDataTableController()` returns, given to `DataTable` as its `controller`. It
 * serves one table at a time; without one, the calls do nothing. Its parts are the hook's options.
 */
type TableController<Row> = Omit<ElementTableController<Row>, 'update'>;

/** The props of `DataTable`; each but `controller` sets the element's property of the same name. */
type DataTableProps<Row> = {
  ref?: Ref<DataTableElement>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  /** The table's parts and remote control (`useDataTableController()`). */
  controller: TableController<Row>;
  /** The rows' vertical padding: `normal` by default. */
  density?: TableDensity;
  /** The rows as a table or as cards: `auto` by default (cards in a narrow table). */
  layout?: TableLayout;
  footer?: FooterMode;
  pagerPosition?: PagerPosition;
  striped?: boolean;
  searchable?: boolean;
  reloadable?: boolean;
  showTotal?: boolean;
  selectableGroups?: boolean;
  rowActionLook?: RowActionLook;
  selectionAppearance?: SelectionAppearance;
  /** The rows of a page: 25 by default. */
  pageSize?: number;
  /** The page sizes the user chooses from; the library's without it. */
  pageSizeOptions?: readonly number[];
  /** Saved filters in the filter drawer: the list the app stores, and how to save, remove and share one. */
  savedFilters?: SavedFilters;
};
