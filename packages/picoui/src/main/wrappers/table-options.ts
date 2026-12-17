import { slottedContent } from '../components/data-table/slot-channel.js';
import { constant } from '../components/shared/utils.js';
import type {
  ColumnEditor as ElementColumnEditor,
  ColumnGroup as ElementColumnGroup,
  TableColumn as ElementTableColumn,
  TableContent as ElementTableContent,
  TableControllerUpdate as ElementTableControllerUpdate,
  TableFilter as ElementTableFilter,
  TextContent as ElementTextContent,
} from '../index.js';
import type {
  ColumnEditorOf,
  ColumnGroupOf,
  TableColumnOf,
  TableControllerOptionsOf,
  TableFilterOf,
  TextContentOf,
} from './api/index.js';

export type { OptionsConverter, SlotValue };
export { changedOptions, createOptionsConverter };

// The options of a framework's `useDataTableController()` as the element's controller takes them: the given ones only.
type OptionsConverter<C, Row> = (
  options: Partial<TableControllerOptionsOf<C, Row>>,
) => ElementTableControllerUpdate<Row>;

// What the framework's component gets to fill a slot with: the content, or the function that gives it, for a
// framework that calls it again itself when its state changes.
type SlotValue<C> = (content: C, render: (() => C) | undefined) => unknown;

// The options a controller's `update()` takes.
const UPDATE_KEYS = constant(
  [
    'source',
    'columns',
    'labels',
    'filters',
    'actions',
    'renderDetail',
    'groupBy',
    'renderGroup',
    'reorder',
    'saveRow',
    'createRow',
    'editFields',
    'title',
    'subtitle',
    'empty',
  ] as const satisfies readonly (keyof TableControllerOptionsOf<unknown, unknown>)[],
);

// The options that are another value than before; `undefined` when none is. One left out stays as it was.
function changedOptions<C, Row>(
  before: TableControllerOptionsOf<C, Row>,
  now: TableControllerOptionsOf<C, Row>,
): Partial<TableControllerOptionsOf<C, Row>> | undefined {
  const changed = UPDATE_KEYS.filter((key) => now[key] !== undefined && now[key] !== before[key]);

  return changed.length === 0 ? undefined : Object.fromEntries(changed.map((key) => [key, now[key]]));
}

// The converter of one table's options. The slots' names are the keys of their content in the framework's tree: a cell's, a row's
// details and a group's header keep theirs from render to render (so their components keep their state), a filter's
// control and an editor get a new one with each call (the table calls again for a control to start anew).
function createOptionsConverter<C, Row>(
  rowKey: keyof Row & string,
  slotValue: SlotValue<C> = (content) => content,
): OptionsConverter<C, Row> {
  let controls = 0;

  // What a function of the app gives, as the table's content: a text or a number is the table's own text; anything
  // else a slot named `name`, which the framework's component fills. `live`: the function may be called again.
  const contentOf = (name: string, render: () => C, live = false): ElementTableContent => {
    const content: unknown = render();

    if (typeof content === 'string' || typeof content === 'number' || typeof content === 'bigint') {
      return String(content);
    }

    return content === null || content === undefined || typeof content === 'boolean'
      ? ''
      : slottedContent(name, slotValue(content as C, live ? render : undefined));
  };

  const keyOf = (row: Row) => String(row[rowKey]);

  const editorOf = (edit: ColumnEditorOf<C, Row>): ElementColumnEditor<Row> =>
    typeof edit === 'function'
      ? (props) => contentOf(`editor-${props.columnKey}-${++controls}`, () => edit(props))
      : edit;

  const columnOf = (column: TableColumnOf<C, Row>): ElementTableColumn<Row> => {
    const { render, edit, ...rest } = column;

    return {
      ...rest,
      ...(render === undefined
        ? {}
        : { render: (row: Row) => contentOf(`cell-${column.key}-${keyOf(row)}`, () => render(row), true) }),
      ...(edit === undefined ? {} : { edit: editorOf(edit) }),
    };
  };

  const columnsOf = (
    entry: TableColumnOf<C, Row> | ColumnGroupOf<C, Row>,
  ): ElementTableColumn<Row> | ElementColumnGroup<Row> =>
    'columns' in entry ? { header: entry.header, columns: entry.columns.map(columnOf) } : columnOf(entry);

  const filterOf = (key: string, filter: TableFilterOf<C>): ElementTableFilter =>
    typeof filter === 'function' ? (props) => contentOf(`filter-${key}-${++controls}`, () => filter(props)) : filter;

  const textOf = (name: string, text: TextContentOf<C>): ElementTextContent =>
    typeof text === 'function' ? () => contentOf(name, text, true) : text;

  return (options) => {
    const { columns, filters, renderDetail, renderGroup, editFields, title, subtitle, empty, ...rest } = options;

    return {
      ...rest,
      ...(columns === undefined ? {} : { columns: columns.map(columnsOf) }),
      ...(filters === undefined ? {} : {
        filters: Object.fromEntries(
          Object.entries(filters).map(([key, entry]) => [
            key,
            typeof entry === 'object' && 'filter' in entry
              ? { label: entry.label, filter: filterOf(key, entry.filter) }
              : filterOf(key, entry),
          ]),
        ),
      }),
      ...(renderDetail === undefined ? {} : {
        renderDetail: (row: Row) => {
          const content: unknown = renderDetail(row);

          // Nothing: a row without details.
          return content === null || content === undefined || content === false || content === ''
            ? null
            : contentOf(`detail-${keyOf(row)}`, () => renderDetail(row), true);
        },
      }),
      ...(renderGroup === undefined
        ? {}
        : { renderGroup: (group) => contentOf(`group-${group.key}`, () => renderGroup(group), true) }),
      ...(editFields === undefined
        ? {}
        : { editFields: editFields.map((field) => ({ ...field, edit: editorOf(field.edit) })) }),
      ...(title === undefined ? {} : { title: textOf('title', title) }),
      ...(subtitle === undefined ? {} : { subtitle: textOf('subtitle', subtitle) }),
      ...(empty === undefined ? {} : { empty: textOf('empty', empty) }),
    };
  };
}
