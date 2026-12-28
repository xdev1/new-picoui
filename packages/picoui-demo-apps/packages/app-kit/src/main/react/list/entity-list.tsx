import type { ReactElement } from 'react';
import { useMemo } from 'react';

import type { FieldOption, TableAction, TableColumn, TableFilters } from 'picoui/react';
import {
  autocompleteFilter,
  booleanFilter,
  DataTable,
  dateRangeFilter,
  generalAction,
  multiRowAction,
  numberRangeFilter,
  selectFilter,
  singleRowAction,
  textFilter,
  useDataTableController,
} from 'picoui/react';

import type { AnyAction, AnyEntity, AnyFieldSpec, SortDirection } from '../../api/index.js';
import { fieldAt, isLink } from '../../shared/model.js';
import type { KitTexts } from '../../texts/texts.js';
import type { FieldViewSpec } from '../api/index.js';
import { pathOf, useNavigateTo } from '../app/navigation.js';
import { useDataProvider } from '../data/queries.js';
import { choiceOptions, LONG_CHOICE } from '../form/form-fields.js';
import { actionLabel, addLabel, recordTitle, useRecordFlows } from '../record/flows.js';
import { FieldContent } from '../record/value-view.js';
import { useKit } from '../shared/context.js';
import { iconImages } from '../shared/icons.js';
import { listOfEntity, pathOfView } from '../shared/views.js';
import { useKitTexts } from '../texts/use-kit-texts.js';
import type { RecordRow as Row } from './sources.js';
import { useFindSource, useRelationOptions } from './sources.js';
import { useSavedFilters } from './use-saved-filters.js';

export type { EntityListProps };
export { EntityList };

type EntityListProps = {
  entity: AnyEntity;
  /**
   * The columns: field paths, or a path with what the app shows in its cells (`render`). Without them, the list is as
   * the entity's module describes it.
   */
  columns?: readonly FieldViewSpec[] | undefined;
  /** The columns hidden at the start (the user shows them). */
  hidden?: readonly string[];
  sort?: { readonly field: string; readonly direction: SortDirection } | undefined;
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
  /** A line below the heading. */
  subtitle?: string | undefined;
  /** The list's name for its saved filters (`AppRoot`'s `savedFilters`); without it, none are saved. */
  name?: string;
};

const unsorted = new Set(['group', 'list', 'files', 'password']);

const pageSizes = [10, 25, 50] as const;

// The same objects on every render: the table is updated by what changed.
const noColumns: readonly string[] = [];
const noActions: readonly AnyAction[] = [];
const noWhere: Readonly<Record<string, unknown>> = {};

// A column's share of the table's width, by what its values need.
const narrowKinds = new Set(['number', 'count', 'boolean']);
const wideKinds = new Set(['longText', 'group']);

const widthOf = (entity: AnyEntity, path: string, field: AnyFieldSpec | undefined) => {
  if (field === undefined || narrowKinds.has(field.kind)) {
    return 0.8;
  }

  return path === entity.title || wideKinds.has(field.kind) || field.multiple ? 2 : 1.3;
};

/**
 * An entity's records as picoui's data table: the columns by their fields' types (a relation as links, a choice's
 * badges, dates in the language's format), sorted, filtered and searched by the backend, with "New", "Open", "Edit",
 * "Delete" and the entity's actions; a link's "Add" and "Remove", a file entity's "Upload" and "Download". Loads again after a change of its entity or of one related to it.
 */
function EntityList(props: EntityListProps): ReactElement {
  const { entity, where = noWhere, fixed, actions = noActions, open, title, subtitle, name } = props;
  const texts = useKitTexts();
  const { app } = useKit();
  const listed = useMemo(() => listOfEntity(app, entity), [app, entity]);
  const views = props.columns ?? listed.columns;
  const hidden = props.hidden ?? (props.columns === undefined ? listed.hidden : noColumns);
  const sort = props.sort ?? (props.columns === undefined ? listed.sort : undefined);
  const columns = useMemo(() => views.map(pathOfView), [views]);
  const flows = useRecordFlows();
  const navigateTo = useNavigateTo();
  const data = useDataProvider();
  const source = useFindSource(entity, where);
  const savedFilters = useSavedFilters(name);
  const relations = useRelationOptions(entity, columns);

  const tableColumns = useMemo(
    () =>
      views.map((view): TableColumn<Row> => {
        const path = pathOfView(view);
        const field = fieldAt(entity, path);

        return {
          key: path,
          header: texts.label(entity.name, path),
          sortable: field !== undefined && !unsorted.has(field.kind),
          hideable: true,
          hidden: hidden.includes(path),
          width: widthOf(entity, path, field),
          align: field?.kind === 'number' || field?.kind === 'count' ? 'end' : 'start',
          render: (row) => <FieldContent entity={entity} view={view} record={row} texts={texts} />,
        };
      }),
    [entity, hidden, texts, views],
  );

  const filters = useMemo(
    () => filtersOf(entity, columns, where, texts, data, relations),
    [entity, columns, where, texts, data, relations],
  );

  const opens = open ?? (pathOf(app, entity) === undefined ? undefined : (row: Row) => navigateTo(entity, row.id));

  const tableActions = useMemo(() => {
    // A new record's page opens at once: what belongs to it is added there.
    const add = async () => {
      if (entity.file) {
        await flows.upload(entity, fixed);

        return;
      }

      const created = await flows.create(entity, fixed === undefined ? {} : { fixed });

      if (created !== undefined && open === undefined) {
        opens?.(created);
      }
    };

    const editable = !isLink(entity)
      || Object.entries(entity.fields).some(([key, field]) =>
        !field.computed && !field.readOnly && entity.link?.includes(key) !== true
      );

    const list: TableAction<Row>[] = [
      generalAction('new', add, {
        label: addLabel(texts, entity, fixed),
        icon: entity.file ? iconImages.upload : iconImages.add,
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

    if (entity.file) {
      list.push(
        singleRowAction('download', (row: Row) => flows.download(row), {
          icon: iconImages.download,
          tip: texts.kit('download'),
          show: 'column',
          default: true,
        }),
      );
    }

    if (editable) {
      list.push(
        singleRowAction('edit', (row: Row) => flows.edit(entity, row), {
          icon: iconImages.edit,
          tip: texts.kit('edit'),
          show: 'both',
          visible: (row) => row.can['edit'] !== false,
        }),
      );
    }

    list.push(
      multiRowAction('delete', (rows: readonly Row[]) => flows.remove(entity, rows), {
        label: texts.kit(isLink(entity) ? 'remove' : 'delete'),
        icon: iconImages.remove,
        danger: true,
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
  }, [actions, entity, fixed, flows, open, opens, texts]);

  const table = useDataTableController<Row>({
    source,
    columns: tableColumns,
    filters,
    actions: tableActions,
    ...(sort === undefined ? {} : { defaultSort: { key: sort.field, direction: sort.direction } }),
    ...(title === undefined ? {} : { title }),
    ...(subtitle === undefined ? {} : { subtitle }),
  });

  return (
    <div className="app-kit__table">
      <DataTable
        controller={table}
        density="compact"
        footer="auto"
        showTotal
        pageSize={50}
        pageSizeOptions={pageSizes}
        {...(savedFilters === undefined ? {} : { savedFilters })}
        searchable={entity.search.length > 0}
        reloadable
      />
    </div>
  );
}

// A filter per column by its field's type; none for a column the list's own conditions fix.
function filtersOf(
  entity: AnyEntity,
  columns: readonly string[],
  where: Readonly<Record<string, unknown>>,
  texts: KitTexts,
  data: ReturnType<typeof useDataProvider>,
  relations: Readonly<Record<string, readonly FieldOption[]>>,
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
        // Nobody types a file's size in bytes.
        if (field.format !== 'bytes') {
          result[path] = numberRangeFilter();
        }

        break;

      case 'date':
      case 'dateTime':
        result[path] = dateRangeFilter();
        break;

      case 'boolean':
        result[path] = booleanFilter();
        break;

      case 'choice':
        result[path] = choiceFilter(choiceOptions(texts, entity.name, path, field));
        break;

      case 'belongsTo': {
        const target = field.target?.();
        const options = relations[path];

        if (options !== undefined) {
          result[path] = selectFilter({ options, multiple: true });
        } else if (target !== undefined) {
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

// A choice's filter: a list of its values, or, of many, those that fit a typed text.
function choiceFilter(options: readonly FieldOption[]): TableFilters[string] {
  return options.length <= LONG_CHOICE
    ? selectFilter({ options, multiple: true })
    : autocompleteFilter({
      multiple: true,
      minQueryLength: 0,
      load: async (search) => {
        const lower = search.trim().toLowerCase();

        return options.filter((option) => option.label.toLowerCase().includes(lower));
      },
    });
}
