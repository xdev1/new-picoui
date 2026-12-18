import { useQueryClient } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { useCallback, useMemo, useRef } from 'react';

import type { RowPage, RowQuery, RowSource, TableAction, TableColumn, TableFilters } from 'picoui/react';
import {
  autocompleteFilter,
  booleanFilter,
  DataTable,
  dateRangeFilter,
  generalAction,
  multiRowAction,
  numberRangeFilter,
  pagingOf,
  selectFilter,
  singleRowAction,
  textFilter,
  useDataTableController,
} from 'picoui/react';

import type { AnyAction, AnyEntity, BaseRecord, FindQuery, SortDirection } from '../api/index.js';
import { pathOf, useNavigateTo } from '../app/navigation.js';
import { findKey, useDataProvider } from '../data/queries.js';
import { choiceLabel } from '../form/form-fields.js';
import { actionLabel, recordTitle, useRecordFlows } from '../record/flows.js';
import { ValueView } from '../record/value-view.js';
import { useKit } from '../shared/context.js';
import { iconImages } from '../shared/icons.js';
import { fieldAt } from '../shared/model.js';
import type { KitTexts } from '../texts/texts.js';
import { useKitTexts } from '../texts/texts.js';
import { whereOf } from './filters.js';

export type { EntityListProps };
export { EntityList };

type Row = BaseRecord & Readonly<Record<string, unknown>>;

type EntityListProps = {
  entity: AnyEntity;
  /** The columns: field paths. */
  columns: readonly string[];
  /** The columns hidden at the start (the user shows them). */
  hidden?: readonly string[];
  sort?: { readonly field: string; readonly direction: SortDirection };
  /** Conditions of its own, besides the user's filters (a record page's tab). */
  where?: Readonly<Record<string, unknown>>;
  /** The values a new record gets and does not show (a tab's parent). */
  fixed?: Readonly<Record<string, unknown>>;
  /** The entity's actions on its rows. */
  actions?: readonly AnyAction[];
  /** In place of the record's page: where "Open" leads (a link's other record). */
  open?: (row: Row) => void;
  /** The heading, after which the number of rows shows. */
  title?: string;
  /** "Delete" removes a link, not a record. */
  removeLabel?: string;
};

const UNSORTED = new Set(['group', 'list', 'files', 'password']);

/**
 * An entity's records as picoui's data table: the columns by their fields' types (a relation as links, a choice's
 * badges, dates in the language's format), sorted, filtered and searched by the backend, with "New", "Open", "Edit",
 * "Delete" and the entity's actions. Loads again after a change of its entity or of one related to it.
 */
function EntityList(props: EntityListProps): ReactElement {
  const { entity, columns, hidden = [], sort, where = {}, fixed, actions = [], open, title, removeLabel } = props;
  const texts = useKitTexts();
  const { app } = useKit();
  const flows = useRecordFlows();
  const navigateTo = useNavigateTo();
  const data = useDataProvider();
  const source = useFindSource(entity, where);

  const tableColumns = useMemo(
    () =>
      columns.map((path): TableColumn<Row> => {
        const field = fieldAt(entity, path);

        return {
          key: path,
          header: texts.label(entity.name, path),
          sortable: field !== undefined && !UNSORTED.has(field.kind),
          hideable: true,
          hidden: hidden.includes(path),
          align: field?.kind === 'number' || field?.kind === 'count' ? 'end' : 'start',
          render: (row) => <ValueView entity={entity} path={path} record={row} texts={texts} />,
        };
      }),
    [columns, entity, hidden, texts],
  );

  const filters = useMemo(() => filtersOf(entity, columns, where, texts, data), [entity, columns, where, texts, data]);

  const opens = open ?? (pathOf(app, entity) === undefined ? undefined : (row: Row) => navigateTo(entity, row.id));

  const tableActions = useMemo(() => {
    const list: TableAction<Row>[] = [
      generalAction('new', () => flows.create(entity, fixed), {
        label: texts.kit('new'),
        icon: iconImages.add,
        variant: 'primary',
      }),
    ];

    if (opens !== undefined) {
      list.push(
        singleRowAction('open', opens, {
          icon: iconImages.open,
          tip: texts.kit('open'),
          show: 'column',
          default: true,
        }),
      );
    }

    list.push(
      singleRowAction('edit', (row: Row) => flows.edit(entity, row), {
        icon: iconImages.edit,
        tip: texts.kit('edit'),
        show: 'both',
        visible: (row) => row.can['edit'] !== false,
      }),
      multiRowAction('delete', (rows: readonly Row[]) => flows.remove(entity, rows), {
        label: removeLabel ?? texts.kit('delete'),
        icon: iconImages.remove,
        variant: 'danger',
      }),
    );

    for (const action of actions) {
      const label = actionLabel(texts, action);
      const allowed = (row: Row) => row.can[action.name] !== false && (action.when?.(row as never) ?? true);

      if (action.target === 'none') {
        list.push(generalAction(action.name, () => flows.run(action, []), { label }));
      } else if (action.target === 'many') {
        list.push(
          multiRowAction(action.name, (rows: readonly Row[]) => flows.run(action, rows.filter(allowed)), { label }),
        );
      } else {
        list.push(
          singleRowAction(action.name, (row: Row) => flows.run(action, [row]), {
            label,
            show: 'toolbar',
            visible: allowed,
          }),
        );
      }
    }

    return list;
  }, [actions, entity, fixed, flows, opens, removeLabel, texts]);

  const table = useDataTableController<Row>({
    source,
    columns: tableColumns,
    filters,
    actions: tableActions,
    ...(sort === undefined ? {} : { defaultSort: { key: sort.field, direction: sort.direction } }),
    ...(title === undefined ? {} : { title }),
  });

  return (
    <div className="app-kit__table">
      <DataTable
        controller={table}
        density="compact"
        footer="auto"
        showTotal
        pageSize={50}
        searchable={entity.search.length > 0}
        reloadable
      />
    </div>
  );
}

// The table's source through TanStack Query: each page a query under the entity's key (cached, shared), the table
// told to load again when one of the entity's queries is invalidated (a change).
function useFindSource(entity: AnyEntity, where: Readonly<Record<string, unknown>>): RowSource<Row> {
  const client = useQueryClient();
  const data = useDataProvider();
  const latest = useRef({ entity, where });

  latest.current = { entity, where };

  const load = useCallback(
    (query: RowQuery, signal: AbortSignal) =>
      new Promise<RowPage<Row>>((resolve, reject) => {
        const { entity: current } = latest.current;
        const find = findOf(current, latest.current.where, query);

        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
        client
          .fetchQuery({
            queryKey: findKey(current, find),
            queryFn: ({ signal: querySignal }) => data.find(current, find, querySignal),
            staleTime: 30_000,
          })
          .then((result) => resolve({ rows: result.records as readonly Row[], total: result.total }), reject);
      }),
    [client, data],
  );

  const onChange = useCallback(
    (listener: () => void) =>
      client.getQueryCache().subscribe((event) => {
        if (
          event.type === 'updated' && event.action.type === 'invalidate'
          && event.query.queryKey[1] === latest.current.entity.name
        ) {
          listener();
        }
      }),
    [client],
  );

  return useMemo(() => ({ load, onChange }), [load, onChange]);
}

// The table's query as the data provider's: its filters as conditions (with the list's own), its search, sort, page.
function findOf(entity: AnyEntity, where: Readonly<Record<string, unknown>>, query: RowQuery): FindQuery<AnyEntity> {
  return {
    where: { ...whereOf(entity, query.filters), ...where } as FindQuery<AnyEntity>['where'] & object,
    search: query.search,
    sort: query.sort === undefined ? [] : [{ field: query.sort.key, direction: query.sort.direction }],
    page: pagingOf(query),
  };
}

// A filter per column by its field's type; none for a column the list's own conditions fix.
function filtersOf(
  entity: AnyEntity,
  columns: readonly string[],
  where: Readonly<Record<string, unknown>>,
  texts: KitTexts,
  data: ReturnType<typeof useDataProvider>,
): TableFilters {
  const result: Record<string, TableFilters[string]> = {};

  for (const path of columns) {
    const field = fieldAt(entity, path);

    if (field === undefined || path in where) {
      continue;
    }

    switch (field.kind) {
      case 'text':
      case 'longText':
      case 'email':
      case 'url':
        result[path] = textFilter({ matchModes: true });
        break;

      case 'number':
      case 'count':
        result[path] = numberRangeFilter();
        break;

      case 'date':
      case 'dateTime':
        result[path] = dateRangeFilter();
        break;

      case 'boolean':
        result[path] = booleanFilter();
        break;

      case 'choice':
        result[path] = selectFilter({
          options: (field.values ?? []).map((value) => ({
            value,
            label: choiceLabel(texts, entity.name, path, value),
          })),
          multiple: true,
        });
        break;

      case 'belongsTo': {
        const target = field.target?.();

        if (target !== undefined) {
          result[path] = autocompleteFilter({
            multiple: true,
            minQueryLength: 0,
            load: async (search, signal) => {
              const found = await data.find(target, { search, page: { offset: 0, limit: 20 } }, signal);

              return found.records.map((record) => ({ value: record.id, label: recordTitle(target, record) }));
            },
          });
        }

        break;
      }
    }
  }

  return result;
}
