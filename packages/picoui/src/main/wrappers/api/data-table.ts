import type {
  BuiltInColumnEditor,
  BuiltInFilter,
  EditorProps,
  EditField as ElementEditField,
  TableColumn as ElementTableColumn,
  TableControllerOptions as ElementTableControllerOptions,
  FilterProps,
  RowGroup,
  TableText,
} from '../../index.js';

export type {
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
};

// The table's parts with a framework's content `C` in place of DOM nodes, for its wrappers.

/** A text or content of the app's own: fixed, or a function, called again when the language changes. */
type TextContentOf<C> = string | (() => C);

/**
 * A filter: one of the library's, or the app's own, a function that gives its control. It is called when the filters
 * open, and again when its value changes from outside (Reset, Clear, a saved filter): not for its own `onChange`, so
 * its control keeps its state and its focus; each call's control is mounted anew.
 */
type TableFilterOf<C> = BuiltInFilter | ((props: FilterProps) => C);

/** A filter with a label of its own, in place of the header of the column of its key. */
type LabeledFilterOf<C> = { label: TableText; filter: TableFilterOf<C> };

/** The filters of a table by their keys in `RowQuery.filters`, in the order they are shown. */
type TableFiltersOf<C> = Readonly<Record<string, TableFilterOf<C> | LabeledFilterOf<C>>>;

/**
 * The editor of a field of the edit form: one of the library's, or the app's own, a function that gives its control.
 * It is called once when the form opens; the control keeps its own state and reports with `change`.
 */
type ColumnEditorOf<C, Row> = BuiltInColumnEditor | ((props: EditorProps<Row>) => C);

/** A field of the edit form that is no column (e.g. notes). */
type EditFieldOf<C, Row> = Omit<ElementEditField<Row>, 'edit'> & { edit: ColumnEditorOf<C, Row> };

/** A column of the table. */
type TableColumnOf<C, Row> = Omit<ElementTableColumn<Row>, 'render' | 'edit'> & {
  /** A cell's content. Without it: the row's field as text. */
  render?: (row: Row) => C;
  /** Its editor in the edit form. */
  edit?: ColumnEditorOf<C, Row>;
};

/** A header over several columns. */
type ColumnGroupOf<C, Row> = {
  header: TableText;
  columns: readonly TableColumnOf<C, Row>[];
};

/** The columns of a table, with their groups. */
type TableColumnsOf<C, Row> = readonly (TableColumnOf<C, Row> | ColumnGroupOf<C, Row>)[];

/**
 * Everything of a table that depends on its rows' type: what `useDataTableController()` takes. A part that is
 * another value than before replaces the table's (nothing is reset or loaded again: see
 * the controller's `update()` of the main entry); `rowKey`, `defaultSort` and `defaultFilters` count only at the
 * start, and a part left out later stays as it was.
 */
type TableControllerOptionsOf<C, Row> =
  & Omit<
    ElementTableControllerOptions<Row>,
    'columns' | 'filters' | 'renderDetail' | 'renderGroup' | 'editFields' | 'title' | 'subtitle' | 'empty'
  >
  & {
    columns: TableColumnsOf<C, Row>;
    filters?: TableFiltersOf<C>;
    /** The details of a row, shown below it; nothing (`null`, `undefined`, `false`, `''`) for a row without. */
    renderDetail?: (row: Row) => C;
    /** The content of a group's header, in place of its key and count. */
    renderGroup?: (group: RowGroup<Row>) => C;
    /** Fields of the edit form that are no columns. */
    editFields?: readonly EditFieldOf<C, Row>[];
    title?: TextContentOf<C>;
    subtitle?: TextContentOf<C>;
    /** What an empty table shows, in place of the library's text. */
    empty?: TextContentOf<C>;
  };
