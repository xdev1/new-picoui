import type { I18nAdapter, TableColumn, TableColumns, TableText } from '../../../index.js';
import type { ResolvedColumn, ResolvedColumns } from './layout.js';

export { humanize, textOf, withHeaders };

// A text of the app: a function is asked each time (it follows the language).
function textOf(text: TableText): string {
  return typeof text === 'function' ? text() : text;
}

// The columns with a header each, as a text: their own, else the app's text of `<labels>.<key>` (the app's default
// namespace), else the key made readable (`firstName`: "First name"). A column group keeps its own header.
function withHeaders<Row>(
  columns: TableColumns<Row>,
  labels: string | undefined,
  i18n: I18nAdapter | undefined,
): ResolvedColumns<Row> {
  const headerOf = (key: string) =>
    (labels === undefined ? null : i18n?.translate(null, `${labels}.${key}`, null, i18n.currentLocale()))
      ?? humanize(key);

  const leafOf = (column: TableColumn<Row>): ResolvedColumn<Row> => ({
    ...column,
    header: column.header === undefined ? headerOf(column.key) : textOf(column.header),
  });

  return columns.map((column) =>
    'columns' in column
      ? { ...column, header: textOf(column.header), columns: column.columns.map(leafOf) }
      : leafOf(column)
  );
}

// A key as a label: its words (camelCase, snake_case, kebab-case) apart, the first one capitalized.
function humanize(key: string): string {
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .toLowerCase();

  return words.charAt(0).toUpperCase() + words.slice(1);
}
