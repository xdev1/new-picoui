import type { AnyAction, AnyEntity, AnyFieldSpec, DataProvider, SortDirection } from 'domain-spec';
import { fieldAt, groupTargetOf, isEmpty, isLink, ownFilterOf, readPath } from 'domain-spec/reading';

import type {
  BuiltInFilter,
  FieldOption,
  IconContent,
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

import type { Watch } from '../data/data-cache.js';
import { keyText } from '../data/data-cache.js';
import type { ActionDialog } from '../record/flows.js';
import { formatValue } from '../record/value-content.js';
import { iconImages } from '../shared/icon-images.js';
import type { EntityListIn } from '../shared/typed-views.js';
import type { Values, ViewKit } from '../shared/view-kit.js';
import { isAllowed, pathOfRecord, showField, shownField } from '../shared/view-kit.js';
import type { FieldViewOf, ListActionView, ListSort, ListSortOption } from '../shared/views.js';
import { completeList, pathOfView, sortOf } from '../shared/views.js';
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
export { createEntityList, listOptionsOf };

/** What an entity's list shows: `C` is what is rendered. */
type EntityListOptions<C> = {
  entity: AnyEntity;
  /**
   * The columns: field paths, or a path with what the app shows in its cells (`render`). Without them, the list is as
   * the entity's module describes it.
   */
  columns?: readonly FieldViewOf<C>[] | undefined;
  /** The columns hidden at the start (the user shows them). */
  hidden?: readonly string[];
  sort?: ListSort | undefined;
  /** The fields with a filter, columns or not; without them, the columns. */
  filters?: readonly string[] | undefined;
  /** Conditions of its own, besides the user's filters (a record page's tab). */
  where?: Values;
  /** The values a new record gets and does not show (a tab's parent). */
  fixed?: Values;
  /** The entity's actions on its rows. */
  actions?: readonly ListActionView[];
  /**
   * What an expanded row shows of its record: fields, or what the app renders. A row whose fields are all empty, or for
   * which the app gives nothing, does not expand.
   */
  detail?: readonly FieldViewOf<C>[] | ((row: Row) => C) | undefined;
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
  /** The columns' headings by path, in place of the app's texts of the entity's fields. */
  headings?: Readonly<Record<string, string>>;
  /** In place of all of the list's own buttons: those that are given, and the app's own. */
  buttons?: ListButtons;
};

type ListButton<A extends readonly unknown[]> = {
  readonly label: string;
  readonly icon?: IconContent;
  readonly onClick: (...args: A) => void;
};

type ListButtons = {
  readonly onNew?: (() => void) | undefined;
  readonly onOpen?: ((row: Row) => void) | undefined;
  readonly onEdit?: ((row: Row) => void) | undefined;
  readonly removable?: boolean | undefined;
  /** The app's own, above the rows. */
  readonly actions?: readonly ListButton<[]>[] | undefined;
  /** The app's own of each row; the first is a double click's where nothing opens. */
  readonly rowActions?: readonly ListButton<[row: Row]>[] | undefined;
};

type ListColumn<C> = Omit<TableColumn<Row>, 'render' | 'edit'> & { readonly render: (row: Row) => C };

// A column's filter has the column's header; any other its own label.
type BuiltInFilters = Readonly<
  Record<string, BuiltInFilter | { readonly label: string; readonly filter: BuiltInFilter }>
>;

/** The list as picoui's table takes it. Each part stays the same object while nothing of it changed. */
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

/** The list as an app writes it, as the kit reads it. */
const listOptionsOf = <E extends AnyEntity, C>({ sort, ...options }: EntityListIn<E, C>): EntityListOptions<C> => ({
  // Untyped below: the paths and the values are the entity's.
  ...(options as unknown as EntityListOptions<C>),
  sort: sortOf(sort as ListSortOption | undefined),
});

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
  const keepOwnViews = createKept<readonly FieldViewOf<C>[] | undefined>();
  const keepHidden = createKept<readonly string[] | undefined>();
  const keepPaths = createKept<readonly string[]>();
  const keepFilterPaths = createKept<readonly string[] | undefined>();
  const keepWhere = createKept<Values>();
  const keepSort = createKept<ListSort | undefined>();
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
    const { entity } = current.options;
    // Lists written in a render are other ones each time, with the same paths.
    const views = keepOwnViews(reasonsOf(current.options.columns), () => current.options.columns);
    const hidden = keepHidden(reasonsOf(current.options.hidden), () => current.options.hidden);
    const filters = keepFilterPaths(reasonsOf(current.options.filters), () => current.options.filters);
    const { field, direction } = current.options.sort ?? {};
    const sort = keepSort([field, direction], () => current.options.sort);
    const described = current.kit.moduleOf(entity)?.list;
    const listed = keepList([entity, described], () => completeList(entity, described));
    const parent = orderedOf()?.entity.order;
    const columns = views ?? keepViews([listed, parent], () => listed.columns.filter((view) => view !== parent));
    const paths = columns.map(pathOfView);

    return {
      columns,
      paths: keepPaths(paths, () => paths),
      hidden: hidden ?? (views === undefined ? listed.hidden : noColumns),
      sort: sort ?? (views === undefined ? listed.sort : undefined),
      filters: filters ?? (views === undefined ? listed.filters : undefined),
      detail: current.options.detail ?? (views === undefined ? listed.detail : undefined),
    };
  };

  const update = (nextKit: ViewKit<C>, nextOptions: EntityListOptions<C>) => {
    current = { kit: nextKit, options: nextOptions };

    const { cache, data, texts, savedFilters: store } = nextKit;
    const { entity, name } = nextOptions;
    const { paths, filters = paths } = viewOf();
    const ordered = orderedOf();

    relations.to([cache, data, entity, filters], () => watchRelationOptions(cache, data, entity, filters));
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
      const { entity, fixed, actions = noActions, open, title, subtitle, sum, headings, buttons } = options;
      const { columns: views, paths, hidden, sort, filters: named, detail } = viewOf();
      const where = keepWhere([keyText([options.where])], () => options.where ?? noValues);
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
        [kit, entity, views, hidden, ordered?.numbered, keyText([headings])],
        () => [
          ...(ordered?.numbered === true ? [numberColumn(kit)] : []),
          ...columnsOf(kit, entity, views, hidden, ordered !== undefined, headings),
        ],
      );
      const filters = keepFilters(
        [entity, paths, named, where, texts, data, found, ordered],
        () => (ordered === undefined ? filtersOf(entity, paths, named, where, texts, data, found) : noFilters),
      );
      const tableActions = keepActions(
        [kit, entity, fixed, actions, open, ordered, kind, ...shownButtons(buttons)],
        () =>
          buttons === undefined
            ? actionsOf(kit, entity, fixed, actions, open, ordered, kind === 'grouped')
            // Functions written in a render: the last ones are called.
            : buttonsOf(kit, entity, buttons, () => current.options.buttons),
      );
      const renderDetail = keepDetail(
        [kit, entity, typeof detail === 'function' ? 'own' : detail],
        () =>
          typeof detail === 'function'
            // Written in a render: the last one is called.
            ? (row) => ownDetailOf(current.options.detail, row)
            : detail && detailOf(kit, entity, detail),
      );
      const order = keepOrder(
        [kit, ordered, groups, sum, kind],
        () => (ordered === undefined ? {} : orderOf(kit, ordered, groups ?? [], parts.state, sum, kind === 'grouped')),
      );

      const reasons = [
        source,
        columns,
        filters,
        tableActions,
        sort,
        title,
        subtitle,
        entity,
        saved,
        renderDetail,
        order,
      ];

      return keepState([kind, ...reasons], () => ({
        kind,
        table: {
          source,
          columns,
          filters,
          actions: tableActions,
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

// `null`: the row does not expand.
const ownDetailOf = <C>(detail: EntityListOptions<C>['detail'], row: Row): C | null => {
  const content = typeof detail === 'function' ? detail(row) : null;

  return (content as unknown) === false || content === undefined || (content as unknown) === '' ? null : content;
};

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
  headings: Readonly<Record<string, string>> = {},
): readonly ListColumn<C>[] {
  return views.map((view) => {
    const path = pathOfView(view);
    const field = fieldAt(entity, path);

    return {
      key: path,
      header: headings[path] ?? kit.texts.label(entity.name, path),
      sortable: !ordered && field !== undefined && !unsorted.has(field.kind),
      hideable: true,
      hidden: hidden.includes(path),
      width: widthOf(entity, path, field),
      align: field?.kind === 'number' || field?.kind === 'count' ? 'end' : 'start',
      render: (row) => showField(kit, entity, view, row),
    };
  });
}

const shownButtons = (buttons: ListButtons | undefined): readonly unknown[] => [
  buttons === undefined,
  buttons?.onNew === undefined,
  buttons?.onOpen === undefined,
  buttons?.onEdit === undefined,
  buttons?.removable === true,
  buttons?.actions,
  buttons?.rowActions,
];

// The question before it and its toast are the flow's.
const deleteAction = <C>({ texts, flows }: ViewKit<C>, entity: AnyEntity): TableAction<Row> =>
  multiRowAction('delete', (rows: readonly Row[]) => flows.remove(entity, rows), {
    label: texts.kit(isLink(entity) ? 'remove' : 'delete'),
    icon: iconImages.remove,
    danger: true,
  });

// The buttons of a list whose app says which ones it has.
const buttonsOf = <C>(
  kit: ViewKit<C>,
  entity: AnyEntity,
  { onNew, onOpen, onEdit, removable, actions = [], rowActions = [] }: ListButtons,
  latest: () => ListButtons | undefined,
): readonly TableAction<Row>[] => [
  ...(onNew === undefined ? [] : [
    generalAction('new', () => latest()?.onNew?.(), {
      label: kit.texts.kit(entity.file ? 'upload' : isLink(entity) ? 'add' : 'new'),
      icon: entity.file ? iconImages.upload : iconImages.add,
      variant: 'primary',
    }),
  ]),
  ...actions.map(({ label, icon, onClick }, index) =>
    generalAction(`action-${index}`, () => onClick(), { label, ...iconOf(icon) })
  ),
  ...(onOpen === undefined ? [] : [
    singleRowAction('open', (row: Row) => latest()?.onOpen?.(row), {
      icon: entity.file ? iconImages.download : iconImages.open,
      tip: kit.texts.kit(entity.file ? 'download' : 'open'),
      show: 'column',
      default: true,
    }),
  ]),
  ...rowActions.map(({ label, icon, onClick }, index) =>
    singleRowAction(`row-action-${index}`, (row: Row) => onClick(row), {
      ...(icon === undefined ? { label } : { icon, tip: label }),
      show: 'both',
      default: onOpen === undefined && index === 0,
    })
  ),
  ...(onEdit === undefined ? [] : [
    singleRowAction('edit', (row: Row) => latest()?.onEdit?.(row), {
      icon: iconImages.edit,
      tip: kit.texts.kit('edit'),
      show: 'both',
      default: onOpen === undefined && rowActions.length === 0,
      visible: (row) => row.can['edit'] !== false,
    }),
  ]),
  ...(removable === true ? [deleteAction(kit, entity)] : []),
];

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

  list.push(deleteAction(kit, entity));

  for (const view of views) {
    const { action, icon, ...dialog }: { action: AnyAction; icon?: IconContent } & ActionDialog = view;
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

// By what a list is another one: its paths, or itself where the app renders some of it.
const reasonsOf = (views: readonly (string | object)[] | undefined): readonly unknown[] => views ?? [undefined];

const iconOf = (icon: IconContent | undefined) => (icon === undefined ? {} : { icon });

// A filter by its type for each field the app names, else for each column that may have one; none for a field the list's
// own conditions fix.
function filtersOf(
  entity: AnyEntity,
  columns: readonly string[],
  named: readonly string[] | undefined,
  where: Readonly<Record<string, unknown>>,
  texts: KitTexts,
  data: DataProvider,
  relations: RelationOptions,
): BuiltInFilters {
  const result: Record<string, BuiltInFilters[string]> = {};

  for (const path of named ?? columns) {
    if (path in where) {
      continue;
    }

    const filter = filterOf(entity, path, texts, data, relations);

    if (filter !== undefined) {
      result[path] = columns.includes(path) ? filter : { label: texts.label(entity.name, path), filter };
    } else if (named !== undefined) {
      throw new Error(`The list of "${entity.name}": "${path}" has no filter of its type.`);
    }
  }

  return result;
}

const ownFilterKinds = new Set(['belongsTo', 'choice', 'boolean']);

function filterOf(
  entity: AnyEntity,
  path: string,
  texts: KitTexts,
  data: DataProvider,
  relations: RelationOptions,
): BuiltInFilter | undefined {
  const own = ownFilterOf(entity, path);
  const field = own ?? fieldAt(entity, path);
  // The rule of a filter of the entity's own gets one value; a field has one of several.
  const multiple = own?.multiple ?? true;

  // Of any other kind the table gives a condition, no value.
  if (own !== undefined && !ownFilterKinds.has(own.kind)) {
    return undefined;
  }

  switch (field?.kind) {
    case 'text':
    case 'longText':
    case 'email':
    case 'url':
      return textFilter({ matchModes: true });

    case 'number':
    case 'count':
      // Nobody types a file's size in bytes.
      return field.format === 'bytes' ? undefined : numberRangeFilter();

    case 'date':
    case 'dateTime':
      return dateRangeFilter();

    case 'boolean':
      return booleanFilter();

    case 'choice':
      return choiceFilter(choiceOptions(texts, entity.name, path, field), multiple);

    case 'belongsTo':
      return relationFilter(field.target?.(), relations[path], data, multiple);

    default:
      return undefined;
  }
}

// A relation's filter: a list of its records, or, of many, those that fit a typed text.
function relationFilter(
  target: AnyEntity | undefined,
  options: readonly FieldOption[] | undefined,
  data: DataProvider,
  multiple: boolean,
): BuiltInFilter | undefined {
  if (options !== undefined || target === undefined) {
    return options && selectFilter({ options, multiple });
  }

  return autocompleteFilter({
    multiple,
    minQueryLength: 0,
    load: async (search, signal) => {
      const found = await data.find(target, { search, page: { offset: 0, limit: 20 } }, signal);

      return found.records.map((record) => ({ value: record.id, label: recordTitle(target, record) }));
    },
  });
}

// A choice's filter: a list of its values, or, of many, those that fit a typed text.
function choiceFilter(options: readonly FieldOption[], multiple: boolean): BuiltInFilter {
  return options.length <= LONG_CHOICE
    ? selectFilter({ options, multiple })
    : autocompleteFilter({
      multiple,
      minQueryLength: 0,
      load: async (search) => {
        const lower = search.trim().toLowerCase();

        return options.filter((option) => option.label.toLowerCase().includes(lower));
      },
    });
}
