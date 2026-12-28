import type {
  BuiltInFilter,
  FieldOption,
  RowGroup,
  RowMove,
  RowSource,
  SavedFilters,
  TableAction,
  TableColumn,
} from 'picoui';
import {
  autocompleteFilter,
  booleanFilter,
  dateRangeFilter,
  generalAction,
  multiRowAction,
  numberRangeFilter,
  selectFilter,
  singleRowAction,
  textFilter,
} from 'picoui';

import type { AnyAction, AnyEntity, AnyFieldSpec, DataProvider, SortDirection } from '../api/index.js';
import type { Watch } from '../data/data-cache.js';
import { keyText } from '../data/data-cache.js';
import type { ActionDialog } from '../record/flows.js';
import { formatValue } from '../record/value-content.js';
import { iconImages } from '../shared/icon-images.js';
import { fieldAt, groupTargetOf, isLink } from '../shared/model.js';
import { isEmpty, readPath } from '../shared/values.js';
import type { Values, ViewKit } from '../shared/view-kit.js';
import { isAllowed, pathOfRecord, showField, shownField } from '../shared/view-kit.js';
import type { FieldViewOf, ListActionView } from '../shared/views.js';
import { completeList, pathOfView } from '../shared/views.js';
import { createKept, createSwitch } from '../shared/watching.js';
import { actionLabel, addLabel, choiceOptions, LONG_CHOICE, recordTitle } from '../texts/labels.js';
import type { KitTexts } from '../texts/texts.js';
import type { OrderedOptions, OrderedPart } from './ordered-list.js';
import { createOrderedSource, GROUP_KEY, moveOf, NUMBER_KEY, watchOrdered } from './ordered-list.js';
import type { RelationOptions } from './relation-options.js';
import { watchRelationOptions } from './relation-options.js';
import type { RecordRow as Row } from './row-source.js';
import { createRowSource, findRequests } from './row-source.js';
import { noSavedFilters, watchSavedFilters } from './saved-filters.js';

export type { EntityListModel, EntityListOptions, EntityListState };
export { createEntityList };

/** What an entity's list shows, for any stack: `C` is what the stack renders. */
type EntityListOptions<C> = {
  entity: AnyEntity;
  /**
   * The columns: field paths, or a path with what the app shows in its cells (`render`). Without them, the list is as
   * the entity's module describes it.
   */
  columns?: readonly FieldViewOf<C>[] | undefined;
  /** The columns hidden at the start (the user shows them). */
  hidden?: readonly string[];
  sort?: { readonly field: string; readonly direction: SortDirection } | undefined;
  /** Conditions of its own, besides the user's filters (a record page's tab). */
  where?: Values;
  /** The values a new record gets and does not show (a tab's parent). */
  fixed?: Values;
  /** The entity's actions on its rows. */
  actions?: readonly ListActionView[];
  /** What an expanded row shows of its record; a row whose fields are all empty does not expand. */
  detail?: readonly FieldViewOf<C>[] | undefined;
  /**
   * For records with an order of their own, all of one parent (`where` names it): the relation field whose records are
   * the groups.
   */
  group?: string | undefined;
  /** Likewise: the records' numbers in a first column. */
  numbered?: boolean | undefined;
  /** Likewise: the number field whose sum each group's header shows. */
  sum?: string | undefined;
  /** In place of the record's page: where "Open" leads (a link's other record). */
  open?: (row: Row) => void;
  /** The heading, after which the number of rows shows. */
  title?: string;
  /** A line below the heading. */
  subtitle?: string | undefined;
  /** The list's name for its saved filters (`AppRoot`'s `savedFilters`); without it, none are saved. */
  name?: string;
};

type ListColumn<C> = Omit<TableColumn<Row>, 'render' | 'edit'> & { readonly render: (row: Row) => C };

type BuiltInFilters = Readonly<Record<string, BuiltInFilter>>;

/** The list as picoui's table takes it, in every stack. Each part stays the same object while nothing of it changed. */
type EntityListState<C> = {
  /**
   * `loading`: nothing to show yet, as it is not known whether there are groups. Another one of the two others is
   * another table.
   */
  readonly kind: 'loading' | 'flat' | 'grouped';
  /** What the table's controller is made of. */
  readonly table: {
    readonly source: RowSource<Row>;
    readonly columns: readonly ListColumn<C>[];
    readonly filters: BuiltInFilters;
    readonly actions: readonly TableAction<Row>[];
    readonly defaultSort?: { key: string; direction: SortDirection };
    readonly title?: string;
    readonly subtitle?: string;
    readonly renderDetail?: (row: Row) => C | null;
    readonly groupBy?: string;
    readonly renderGroup?: (group: RowGroup<Row>) => C;
    readonly reorder?: (move: RowMove<Row>) => Promise<void>;
  };
  /** The settings of the table's element. */
  readonly settings: {
    readonly density: 'compact';
    readonly layout: 'auto' | 'table';
    readonly footer: 'auto';
    readonly showTotal: true;
    readonly pageSize: number;
    readonly pageSizeOptions: readonly number[];
    readonly reloadable: true;
    readonly searchable: boolean;
    readonly savedFilters?: SavedFilters;
  };
};

/** An entity's list; it changes by itself when a relation's options or the saved filters are loaded. */
type EntityListModel<C> = Watch<EntityListState<C>> & {
  /** Other options, or a kit with other parts: with each render is fine. Tells no one: who calls it reads the state. */
  update(kit: ViewKit<C>, options: EntityListOptions<C>): void;
};

const unsorted = new Set(['group', 'list', 'files', 'password']);

const pageSizes = [10, 25, 50] as const;

// A list whose rows are dragged is one page: all of it is there to drop on.
const wholeList = [1000] as const;

// The same objects each time: the table is updated by what changed.
const noColumns: readonly string[] = [];
const noActions: readonly ListActionView[] = [];
const noValues: Values = {};
const noFilters: BuiltInFilters = {};

const noParts: Watch<readonly OrderedPart[] | undefined> = { state: () => undefined, subscribe: () => () => {} };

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
 * An entity's records as the parts of picoui's data table: the columns by their fields' types, sorted, filtered and
 * searched by the backend, with "New", "Open", "Edit", "Delete" and the entity's actions; a link's "Add" and "Remove",
 * a file entity's "Upload" and "Download". The table loads again after a change of its entity or of one related to it.
 *
 * The records of one parent that have an order of their own are all on one page, dragged to their places, in the
 * groups of `group` too.
 */
function createEntityList<C>(kit: ViewKit<C>, options: EntityListOptions<C>): EntityListModel<C> {
  const relations = createSwitch<RelationOptions>({ state: () => ({}), subscribe: () => () => {} });
  const savedFilters = createSwitch<SavedFilters | undefined>(noSavedFilters);
  const parts = createSwitch(noParts);

  const keepList = createKept<ReturnType<typeof completeList<FieldViewOf<C>>>>();
  const keepViews = createKept<readonly FieldViewOf<C>[]>();
  const keepPaths = createKept<readonly string[]>();
  const keepSource = createKept<RowSource<Row>>();
  const keepColumns = createKept<readonly ListColumn<C>[]>();
  const keepFilters = createKept<BuiltInFilters>();
  const keepActions = createKept<readonly TableAction<Row>[]>();
  const keepOrdered = createKept<OrderedOptions | undefined>();
  const keepOrder = createKept<OrderParts<C>>();
  const keepDetail = createKept<((row: Row) => C | null) | undefined>();
  const keepState = createKept<EntityListState<C>>();

  let current = { kit, options };

  // The records with an order of their own, where the list has all those of one parent.
  const orderedOf = () => {
    const { entity, where = noValues, group, numbered = false } = current.options;

    return keepOrdered(
      [entity, keyText([where]), group, numbered],
      () => entity.order !== undefined && entity.order in where ? { entity, where, group, numbered } : undefined,
    );
  };

  // What the list shows: as it is told, else as the entity's module describes it.
  const viewOf = () => {
    const { entity, columns: views, hidden, sort } = current.options;
    const described = current.kit.moduleOf(entity)?.list;
    const listed = keepList([entity, described], () => completeList(entity, described));
    const parent = orderedOf()?.entity.order;
    const columns = views ?? keepViews([listed, parent], () => listed.columns.filter((view) => view !== parent));

    return {
      columns,
      paths: keepPaths([columns], () => columns.map(pathOfView)),
      hidden: hidden ?? (views === undefined ? listed.hidden : noColumns),
      sort: sort ?? (views === undefined ? listed.sort : undefined),
      detail: current.options.detail ?? (views === undefined ? listed.detail : undefined),
    };
  };

  const update = (nextKit: ViewKit<C>, nextOptions: EntityListOptions<C>) => {
    current = { kit: nextKit, options: nextOptions };

    const { cache, data, texts, savedFilters: store } = nextKit;
    const { entity, name } = nextOptions;
    const { paths } = viewOf();
    const ordered = orderedOf();

    relations.to([cache, data, entity, paths], () => watchRelationOptions(cache, data, entity, paths));
    savedFilters.to(
      [store, name],
      () => (store === undefined || name === undefined ? noSavedFilters : watchSavedFilters(store, name)),
    );
    parts.to(
      [cache, data, texts, ordered],
      () => (ordered?.group === undefined ? noParts : watchOrdered(cache, data, texts, ordered)),
    );
  };

  update(kit, options);

  return {
    update,
    state: () => {
      const { kit, options } = current;
      const { cache, data, texts } = kit;
      const { entity, where = noValues, fixed, actions = noActions, open, title, subtitle, sum } = options;
      const { columns: views, paths, hidden, sort, detail } = viewOf();
      const ordered = orderedOf();
      const groups = parts.state();
      const found = relations.state();
      const saved = savedFilters.state();

      const kind = ordered?.group === undefined
        ? 'flat'
        : groups === undefined
        ? 'loading'
        : groups.some((part) => part.key !== '')
        ? 'grouped'
        : 'flat';

      const source = keepSource([cache, ordered], () =>
        ordered === undefined
          ? createRowSource(
            cache,
            () => findRequests(current.kit.data, current.options.entity, current.options.where ?? noValues),
          )
          : createOrderedSource(cache, () => ({
            data: current.kit.data,
            texts: current.kit.texts,
            options: ordered,
          })));
      const columns = keepColumns(
        [kit, entity, views, hidden, ordered?.numbered],
        () => [
          ...(ordered?.numbered === true ? [numberColumn(kit)] : []),
          ...columnsOf(kit, entity, views, hidden, ordered !== undefined),
        ],
      );
      const filters = keepFilters(
        [entity, paths, where, texts, data, found, ordered],
        () => (ordered === undefined ? filtersOf(entity, paths, where, texts, data, found) : noFilters),
      );
      const buttons = keepActions(
        [kit, entity, fixed, actions, open, ordered, kind],
        () => actionsOf(kit, entity, fixed, actions, open, ordered, kind === 'grouped'),
      );
      const renderDetail = keepDetail(
        [kit, entity, detail],
        () => (detail === undefined ? undefined : detailOf(kit, entity, detail)),
      );
      const order = keepOrder(
        [kit, ordered, groups, sum, kind],
        () => (ordered === undefined ? {} : orderOf(kit, ordered, groups ?? [], parts.state, sum, kind === 'grouped')),
      );

      const reasons = [source, columns, filters, buttons, sort, title, subtitle, entity, saved, renderDetail, order];

      return keepState([kind, ...reasons], () => ({
        kind,
        table: {
          source,
          columns,
          filters,
          actions: buttons,
          ...(sort === undefined || ordered !== undefined
            ? {}
            : { defaultSort: { key: sort.field, direction: sort.direction } }),
          ...(title === undefined ? {} : { title }),
          ...(subtitle === undefined ? {} : { subtitle }),
          ...(renderDetail === undefined ? {} : { renderDetail }),
          ...order,
        },
        settings: {
          density: 'compact',
          layout: ordered === undefined ? 'auto' : 'table',
          footer: 'auto',
          showTotal: true,
          pageSize: ordered === undefined ? 50 : wholeList[0],
          pageSizeOptions: ordered === undefined ? pageSizes : wholeList,
          reloadable: true,
          searchable: entity.search.length > 0,
          ...(saved === undefined || ordered !== undefined ? {} : { savedFilters: saved }),
        },
      }));
    },
    subscribe: (listener) => {
      const ends = [relations.subscribe(listener), savedFilters.subscribe(listener), parts.subscribe(listener)];

      return () => ends.forEach((end) => end());
    },
  };
}

type OrderParts<C> = Pick<EntityListState<C>['table'], 'groupBy' | 'renderGroup' | 'reorder'>;

// Dragging, and the groups with their headers: a group's title and the sum of its records.
function orderOf<C>(
  kit: ViewKit<C>,
  { entity, group }: OrderedOptions,
  parts: readonly OrderedPart[],
  latestParts: () => readonly OrderedPart[] | undefined,
  sum: string | undefined,
  grouped: boolean,
): OrderParts<C> {
  const field = sum === undefined ? undefined : entity.fields[sum];

  // Moves are saved one after the other: each by where the ones before it led.
  const reorder = async (move: RowMove<Row>) => {
    const to = moveOf(move, latestParts(), grouped ? group : undefined);

    if (to !== undefined) {
      await kit.flows.move(entity, move.row.id, to);
    }
  };

  const renderGroup = ({ key }: RowGroup<Row>) => {
    const { title = '', items = [] } = parts.find((part) => part.key === key) ?? {};

    if (sum === undefined || field === undefined) {
      return kit.show(title);
    }

    const total = items.reduce((all, { record }) => all + Number(record[sum] ?? 0), 0);

    return kit.show([{ text: `${title} ` }, { text: formatValue(field, total, kit.texts), muted: true }]);
  };

  return { reorder, ...(grouped ? { groupBy: GROUP_KEY, renderGroup } : {}) };
}

// The fields of an expanded row that have a value; none: the row does not expand.
const detailOf = <C>(kit: ViewKit<C>, entity: AnyEntity, detail: readonly FieldViewOf<C>[]) => (row: Row) => {
  const filled = detail.filter((view) => !isEmpty(readPath(row, pathOfView(view))));

  return filled.length === 0 ? null : kit.showFields(filled.map((view) => shownField(kit, entity, view, row)));
};

const numberColumn = <C>(kit: ViewKit<C>): ListColumn<C> => ({
  key: NUMBER_KEY,
  header: '#',
  sortable: false,
  hideable: false,
  width: 0.5,
  align: 'end',
  render: (row) => kit.show(String(row[NUMBER_KEY])),
});

function columnsOf<C>(
  kit: ViewKit<C>,
  entity: AnyEntity,
  views: readonly FieldViewOf<C>[],
  hidden: readonly string[],
  ordered: boolean,
): readonly ListColumn<C>[] {
  return views.map((view) => {
    const path = pathOfView(view);
    const field = fieldAt(entity, path);

    return {
      key: path,
      header: kit.texts.label(entity.name, path),
      sortable: !ordered && field !== undefined && !unsorted.has(field.kind),
      hideable: true,
      hidden: hidden.includes(path),
      width: widthOf(entity, path, field),
      align: field?.kind === 'number' || field?.kind === 'count' ? 'end' : 'start',
      render: (row) => showField(kit, entity, view, row),
    };
  });
}

function actionsOf<C>(
  kit: ViewKit<C>,
  entity: AnyEntity,
  parent: Values | undefined,
  actions: readonly ListActionView[],
  open: ((row: Row) => void) | undefined,
  ordered: OrderedOptions | undefined,
  grouped: boolean,
): readonly TableAction<Row>[] {
  const { texts, router, flows, moduleOf } = kit;
  const group = ordered?.group;
  const groupTarget = groupTargetOf(entity, group);
  // A form does not ask for a group while there is none.
  const fixed = group === undefined || grouped ? parent : { ...parent, [group]: undefined };

  const openPage = (row: Row) => {
    const path = pathOfRecord(kit, entity, row.id);

    if (path !== undefined) {
      router.navigate(path);
    }
  };
  const opens = open ?? (moduleOf(entity) === undefined ? undefined : openPage);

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

  if (groupTarget?.order !== undefined) {
    const where = { [groupTarget.order]: ordered?.where[entity.order ?? ''] };

    list.push(
      generalAction('manage', () => flows.manage(groupTarget, where), {
        label: texts.kit('manage', { entity: texts.entity(groupTarget, true) }),
        icon: iconImages.list,
      }),
    );
  }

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

  const views = actions.map((view) => ('action' in view ? view : { action: view }));
  // What a double click does where it opens nothing: the first action on one record, else "Edit".
  const main = opens !== undefined || entity.file ? undefined : views.find((view) => view.action.target === 'one');

  if (editable) {
    const options = ordered === undefined || fixed === undefined ? {} : { fixed };

    list.push(
      singleRowAction('edit', (row: Row) => flows.edit(entity, row, options), {
        icon: iconImages.edit,
        tip: texts.kit('edit'),
        show: 'both',
        default: opens === undefined && !entity.file && main === undefined,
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

  for (const view of views) {
    const { action, icon, ...dialog }: { action: AnyAction; icon?: string } & ActionDialog = view;
    const label = actionLabel(texts, action);
    const allowed = (row: Row) => isAllowed(action, row);

    if (action.target === 'none') {
      list.push(generalAction(action.name, () => flows.run(action, [], dialog), { label, ...iconOf(icon) }));
    } else if (action.target === 'many') {
      list.push(
        multiRowAction(action.name, (rows: readonly Row[]) => flows.run(action, rows.filter(allowed), dialog), {
          label,
          ...iconOf(icon),
        }),
      );
    } else {
      list.push(
        singleRowAction(action.name, (row: Row) => flows.run(action, [row], dialog), {
          label,
          ...iconOf(icon),
          show: icon === undefined ? 'toolbar' : 'both',
          default: view === main,
          visible: allowed,
        }),
      );
    }
  }

  return list;
}

const iconOf = (icon: string | undefined) => (icon === undefined ? {} : { icon });

// A filter per column by its field's type; none for a column the list's own conditions fix.
function filtersOf(
  entity: AnyEntity,
  columns: readonly string[],
  where: Readonly<Record<string, unknown>>,
  texts: KitTexts,
  data: DataProvider,
  relations: RelationOptions,
): BuiltInFilters {
  const result: Record<string, BuiltInFilter> = {};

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
function choiceFilter(options: readonly FieldOption[]): BuiltInFilter {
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
