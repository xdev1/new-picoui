import { useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useMemo, useRef, useState } from 'react';

import type { FilterValue, TableActions, TableColumn, TableFilter, TableFilters } from 'picoui/react';
import {
  autocompleteFilter,
  booleanFilter,
  DataTable,
  dateRangeFilter,
  generalAction,
  Link,
  multiRowAction,
  numberRangeFilter,
  selectFilter,
  singleRowAction,
  textFilter,
  useDataTableController,
} from 'picoui/react';

import type { AnyResource, FieldSpec, ResourceRecord } from '../api.js';
import { LIST_STALE_TIME, onDataChange, ROOT_KEY } from '../core/data.js';
import type { Search } from '../core/list-state.js';
import { searchOfQuery, startOfSearch } from '../core/list-state.js';
import { useTexts } from '../texts/use-texts.js';
import { canRemove, canUpdate, useActions } from './actions.js';
import type { Open } from './context.js';
import { useResourceForm } from './form.js';
import { pathOf, showValue } from './values.js';

export type { ResourceTableProps };
export { ResourceTable };

type ResourceTableProps = {
  resource: AnyResource;
  /** Leads to a record's page. */
  open: Open;
  /** Where the table starts: a list's address. */
  start?: Search;
  /** The table's query as an address, with each load. */
  onSearch?: (search: Search) => void;
  /** Filters the user does not see: only these records, and what a new one gets. */
  fixed?: Readonly<Record<string, FilterValue>>;
};

// Three dots in a row (Tabler's `dots`, MIT).
const dots = `url("data:image/svg+xml,${
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'>`
      + `<path d='M4 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M18 12a1 1 0 1 0 2 0a1 1 0 1 `
      + `0-2 0'/></svg>`,
  )
}")`;

// Tabler's `plus` (MIT).
const plusIcon = `url("data:image/svg+xml,${
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' `
      + `stroke-linecap='round'><path d='M12 5v14M5 12h14'/></svg>`,
  )
}")`;

const noFilters: Readonly<Record<string, FilterValue>> = {};

function filterOf(field: FieldSpec<ResourceRecord>): TableFilter | undefined {
  const { reference } = field;

  if (reference !== undefined) {
    const option = (record: ResourceRecord) => ({ value: String(record.id), label: reference.title(record) });

    return autocompleteFilter({
      minQueryLength: 0,
      load: async (query, signal) =>
        (await reference.data.list({ page: 1, pageSize: 20, search: query, filters: {} }, signal)).rows.map(option),
      optionsOf: async (ids) => (await reference.data.getMany(ids, new AbortController().signal)).map(option),
    });
  }

  switch (field.kind) {
    case 'number':
      return numberRangeFilter();
    case 'boolean':
      return booleanFilter();
    case 'date':
    case 'dateTime':
      return dateRangeFilter();
    case 'enum':
      return selectFilter({
        options: field.values.map((value) => ({ value, label: field.options?.[value] ?? value })),
      });
    case 'enums':
      return undefined;
    default:
      return textFilter();
  }
}

/** The records of a resource in a table, with "New", the rows' actions and the selection's. */
function ResourceTable({ resource, open, start, onSearch, fixed = noFilters }: ResourceTableProps): ReactNode {
  const client = useQueryClient();
  const texts = useTexts();
  const { text } = texts;
  const openForm = useResourceForm();
  const actions = useActions(resource);

  const columns = resource.fields.filter(({ key }) => resource.columns.includes(key) && !(key in fixed));

  columns.sort((a, b) => resource.columns.indexOf(a.key) - resource.columns.indexOf(b.key));

  const filters: TableFilters = Object.fromEntries(columns.flatMap((field) => {
    const filter = filterOf(field);

    return filter === undefined ? [] : [[field.key, { label: field.label, filter }]];
  }));

  // Where the table starts, of the first render.
  const [first] = useState(() => startOfSearch(start ?? {}, columns.map(({ key }) => key)));

  // The query the table loaded last: asked for again, it is a reload, which the cache must not answer.
  const lastLoad = useRef('');

  const source = useMemo(() => ({
    load: (query: Parameters<AnyResource['data']['list']>[0]) => {
      const asked = { ...query, filters: { ...query.filters, ...fixed } };
      const key = JSON.stringify([resource.name, asked]);
      const reload = key === lastLoad.current;

      lastLoad.current = key;

      onSearch?.(searchOfQuery(query, fixed));

      return client.fetchQuery({
        queryKey: [ROOT_KEY, resource.name, 'list', asked],
        queryFn: ({ signal }) => resource.data.list(asked, signal),
        staleTime: reload ? 0 : LIST_STALE_TIME,
        retry: false,
      });
    },
    onChange: (listener: () => void) => onDataChange(client, listener),
  }), [client, resource, JSON.stringify(fixed)]);

  const custom = Object.entries(resource.actions);

  // A row's actions, in its menu.
  const rowActions = [
    singleRowAction<ResourceRecord>('open', (row) => open(resource, row.id), {
      label: text('open', null),
      default: true,
    }),
    ...(resource.data.update === undefined ? [] : [
      singleRowAction<ResourceRecord>('edit', (row) => openForm(resource, { record: row }), {
        label: text('edit', null),
        visible: (row) => canUpdate(resource, row),
      }),
    ]),
    ...custom.map(([key, action]) =>
      singleRowAction<ResourceRecord>(`row-${key}`, (row) => void actions.run(action, [row]), {
        label: action.label,
        danger: action.danger === true,
        ...(action.visible === undefined ? {} : { visible: action.visible }),
      })
    ),
    ...(resource.data.remove === undefined ? [] : [
      singleRowAction<ResourceRecord>('delete', (row) => void actions.remove([row]), {
        label: text('delete', null),
        danger: true,
        visible: (row) => canRemove(resource, row),
      }),
    ]),
  ];

  const tableActions: TableActions<ResourceRecord> = [
    ...(resource.data.create !== undefined && (resource.can.create?.() ?? true)
      ? [generalAction('new', () => openForm(resource, { fixed }), {
        label: resource.singular === undefined ? text('new', null) : text('newOne', { singular: resource.singular }),
        icon: plusIcon,
        variant: 'primary',
      })]
      : []),
    {
      type: 'menu',
      key: 'row',
      icon: dots,
      tip: text('actions', null),
      variant: 'subtle',
      chevron: false,
      actions: rowActions,
    },
    ...custom.map(([key, action]) =>
      multiRowAction<ResourceRecord>(`rows-${key}`, (rows) => void actions.run(action, rows), {
        label: action.label,
        danger: action.danger === true,
      })
    ),
    ...(resource.data.remove === undefined ? [] : [
      multiRowAction<ResourceRecord>('delete-selected', (rows) => void actions.remove(rows), {
        label: text('delete', null),
        danger: true,
      }),
    ]),
  ];

  const controller = useDataTableController<ResourceRecord>({
    source,
    columns: columns.map((field, index) => ({
      key: field.key as keyof ResourceRecord,
      header: field.label,
      sortable: field.kind !== 'enums',
      // The first column leads to the record.
      render: (row) =>
        index === 0 && field.cell === undefined && field.reference === undefined
          ? (
            <Link href={pathOf(resource, row.id)} onNavigate={() => open(resource, row.id)}>
              {showValue(field, row, texts, open)}
            </Link>
          )
          : showValue(field, row, texts, open),
    } satisfies TableColumn<ResourceRecord>)),
    filters,
    actions: tableActions,
    defaultPage: first.defaultPage,
    defaultSearch: first.defaultSearch,
    ...(first.defaultSort === undefined
      ? {}
      : { defaultSort: first.defaultSort as { key: keyof ResourceRecord; direction: 'asc' | 'desc' } }),
    defaultFilters: first.defaultFilters,
  });

  return <DataTable controller={controller} density="compact" searchable reloadable striped />;
}
