import type { TableContent, TableText } from './content.js';
import type { EditorProps } from './editors.js';
import type { FilterProps } from './filters.js';
import type { ColumnAlign } from './settings.js';

export type {
  BuiltInColumnEditor,
  BuiltInFilter,
  ColumnEditor,
  ColumnGroup,
  EditField,
  LabeledFilter,
  TableCardPlace,
  TableColumn,
  TableColumns,
  TableFilter,
  TableFilters,
};

declare const builtInFilter: unique symbol;

declare const builtInEditor: unique symbol;

/** A filter of the library: what `textFilter()`, `selectFilter()`, … return. */
type BuiltInFilter = { readonly [builtInFilter]: true };

/**
 * A filter: one of the library's, or the app's own, a function that gives its control. It is called
 * when the filters open, and again when its value changes from outside (Reset, Clear, a saved
 * filter): not for its own `onChange`, so its control keeps its state and its focus.
 */
type TableFilter = BuiltInFilter | ((props: FilterProps) => TableContent);

/** A filter with a label of its own, in place of the header of the column of its key. */
type LabeledFilter = { label: TableText; filter: TableFilter };

/** The filters of a table by their keys in `RowQuery.filters`, in the order they are shown. */
type TableFilters = Readonly<Record<string, TableFilter | LabeledFilter>>;

/** An editor of the library: what `textColumnEditor()`, `selectColumnEditor()`, … return. */
type BuiltInColumnEditor = { readonly [builtInEditor]: true };

/**
 * The editor of a field of the edit form: one of the library's, or the app's own, a function that
 * gives its control. It is called once when the form opens; the control keeps its own state and
 * reports with `change`.
 */
type ColumnEditor<Row> = BuiltInColumnEditor | ((props: EditorProps<Row>) => TableContent);

/** A field of the edit form that is no column (e.g. notes). */
type EditField<Row> = {
  key: keyof Row & string;
  label: TableText;
  edit: ColumnEditor<Row>;
};

/** A column of the table. */
type TableColumn<Row> = {
  /** The row's field it shows, and its key for sorting. */
  key: keyof Row & string;
  /** Its heading. Without one: the app's text of `<labels>.<key>`, else the key made readable. */
  header?: TableText;
  /**
   * A number: a share of the free width (default `1`); a text: a CSS length (`'8em'`, in the
   * table's `em`).
   */
  width?: number | string;
  /** Its header sorts the table (default `false`). */
  sortable?: boolean;
  /** The user can change its width (default `true`). */
  resizable?: boolean;
  /** Aligns the header and the cells (default `'start'`). */
  align?: ColumnAlign;
  /** A cell's content. Without it: the row's field as text. */
  render?: (row: Row) => TableContent;
  /** Its editor in the edit form. */
  edit?: ColumnEditor<Row>;
  /** The text wraps (default `false`: one line, cut off with an ellipsis). */
  wrap?: boolean;
  /** The user can hide it (the column menu). */
  hideable?: boolean;
  /** Hidden at the start; only on a `hideable` column. */
  hidden?: boolean;
  /**
   * Its place in a card (the rows as cards): with one, the card is an entry of a list, without the
   * columns' labels. Without one: a line of the card, its header as the label.
   */
  card?: TableCardPlace;
};

/**
 * A column's place in a card that is an entry of a list: `title` (the entry's first line, bold),
 * `text` (below it, muted, at most two lines), `detail` (one small muted line of all of them,
 * a dot between two).
 */
type TableCardPlace = 'title' | 'text' | 'detail';

/** A header over several columns. */
type ColumnGroup<Row> = {
  header: TableText;
  columns: readonly TableColumn<Row>[];
};

/** The columns of a table, with their groups. */
type TableColumns<Row> = readonly (TableColumn<Row> | ColumnGroup<Row>)[];
