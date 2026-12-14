import type { ReactNode } from 'react';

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
  ColumnEditor,
  ColumnGroup,
  TableColumn,
  TableControllerOptions,
  TableFilter,
  TextContent,
} from './api/index.js';

export type { OptionsConverter };
export { changedOptions, createOptionsConverter };

// The options of the React hook as the element's controller takes them: the given ones only.
type OptionsConverter<Row> = (options: Partial<TableControllerOptions<Row>>) => ElementTableControllerUpdate<Row>;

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
  ] as const satisfies readonly (keyof TableControllerOptions<unknown>)[],
);

// The options that are another value than before; `undefined` when none is. One left out stays as it was.
function changedOptions<Row>(
  before: TableControllerOptions<Row>,
  now: TableControllerOptions<Row>,
): Partial<TableControllerOptions<Row>> | undefined {
  const changed = UPDATE_KEYS.filter((key) => now[key] !== undefined && now[key] !== before[key]);

  return changed.length === 0 ? undefined : Object.fromEntries(changed.map((key) => [key, now[key]]));
}

// What React renders, as the table's content: a text or a number is the table's own text; anything else a slot
// named `name`, which the React component fills.
function contentOf(name: string, node: ReactNode): ElementTableContent {
  if (typeof node === 'string' || typeof node === 'number' || typeof node === 'bigint') {
    return String(node);
  }

  return node === null || node === undefined || typeof node === 'boolean' ? '' : slottedContent(name, node);
}

// The converter of one table's options. The slots' names are the React keys of their content: a cell's, a row's
// details and a group's header keep theirs from render to render (so their components keep their state), a filter's
// control and an editor get a new one with each call (the table calls again for a control to start anew).
function createOptionsConverter<Row>(rowKey: keyof Row & string): OptionsConverter<Row> {
  let controls = 0;

  const keyOf = (row: Row) => String(row[rowKey]);

  const editorOf = (edit: ColumnEditor<Row>): ElementColumnEditor<Row> =>
    typeof edit === 'function'
      ? (props) => contentOf(`editor-${props.columnKey}-${++controls}`, edit(props))
      : edit;

  const columnOf = (column: TableColumn<Row>): ElementTableColumn<Row> => {
    const { render, edit, ...rest } = column;

    return {
      ...rest,
      ...(render === undefined
        ? {}
        : { render: (row: Row) => contentOf(`cell-${column.key}-${keyOf(row)}`, render(row)) }),
      ...(edit === undefined ? {} : { edit: editorOf(edit) }),
    };
  };

  const columnsOf = (
    entry: TableColumn<Row> | ColumnGroup<Row>,
  ): ElementTableColumn<Row> | ElementColumnGroup<Row> =>
    'columns' in entry ? { header: entry.header, columns: entry.columns.map(columnOf) } : columnOf(entry);

  const filterOf = (key: string, filter: TableFilter): ElementTableFilter =>
    typeof filter === 'function' ? (props) => contentOf(`filter-${key}-${++controls}`, filter(props)) : filter;

  const textOf = (name: string, text: TextContent): ElementTextContent =>
    typeof text === 'function' ? () => contentOf(name, text()) : text;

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
          const node = renderDetail(row);

          // Nothing: a row without details.
          return node === null || node === undefined || node === false || node === ''
            ? null
            : contentOf(`detail-${keyOf(row)}`, node);
        },
      }),
      ...(renderGroup === undefined
        ? {}
        : { renderGroup: (group) => contentOf(`group-${group.key}`, renderGroup(group)) }),
      ...(editFields === undefined
        ? {}
        : { editFields: editFields.map((field) => ({ ...field, edit: editorOf(field.edit) })) }),
      ...(title === undefined ? {} : { title: textOf('title', title) }),
      ...(subtitle === undefined ? {} : { subtitle: textOf('subtitle', subtitle) }),
      ...(empty === undefined ? {} : { empty: textOf('empty', empty) }),
    };
  };
}
