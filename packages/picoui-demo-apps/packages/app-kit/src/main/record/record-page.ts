import type { AnyAction, AnyEntity, SortDirection } from '../api/index.js';
import type { DataState, Watch } from '../data/data-cache.js';
import { recordQuery } from '../data/queries.js';
import type { EntityListOptions } from '../list/entity-list.js';
import { pathFrom } from '../router/paths.js';
import type { IconName } from '../shared/icon-images.js';
import type { Relation } from '../shared/model.js';
import { fieldPaths } from '../shared/model.js';
import { textKey } from '../shared/utils.js';
import { isEmpty, readPath } from '../shared/values.js';
import type { AnyRecord, ShownField, ViewKit } from '../shared/view-kit.js';
import { isAllowed, pathOfRecord, shownField } from '../shared/view-kit.js';
import type { FieldViewOf, ListTabView, RecordPageView, RelatedTabView } from '../shared/views.js';
import { completeList, OVERVIEW, pathOfView } from '../shared/views.js';
import { createKept, createSwitch } from '../shared/watching.js';
import { actionLabel, recordTitle } from '../texts/labels.js';

export type { PageAction, PageContent, PageTab, RecordPageModel, RecordPageOptions, RecordPageState };
export { createRecordPage };

/** Which record's page: of which module, and its shown tab. */
type RecordPageOptions<C> = {
  /** The module's key: the start of the page's path. */
  module: string;
  entity: AnyEntity;
  page: RecordPageView<C>;
  id: string;
  /** The shown tab's key; none, or one the page does not have: the overview. */
  tab: string | undefined;
};

/** A button of the page's header. */
type PageAction = {
  readonly key: string;
  readonly label: string;
  readonly icon?: IconName;
  readonly disabled: boolean;
  run(): Promise<void>;
};

type PageTab<C> = { readonly key: string; readonly label: string; readonly icon?: C | undefined };

/** What the shown tab has: the record's fields, a list, or what the app shows. */
type PageContent<C> =
  | { readonly kind: 'fields'; readonly fields: readonly ShownField<C>[] }
  | { readonly kind: 'list'; readonly list: EntityListOptions<C> }
  | { readonly kind: 'own'; readonly content: C };

/** The page as a stack renders it; the same object while nothing of it changed. */
type RecordPageState<C> =
  | { readonly kind: 'pending' }
  | { readonly kind: 'missing' }
  /** The app's own page. */
  | { readonly kind: 'own'; readonly content: C }
  | {
    readonly kind: 'page';
    readonly title: string;
    /** The choices with tones. */
    readonly badges: readonly ShownField<C>[];
    /** The fields of the line below the title that have a value. */
    readonly subtitle: readonly ShownField<C>[];
    readonly actions: readonly PageAction[];
    /** The overview first. */
    readonly tabs: readonly PageTab<C>[];
    /** The shown tab's key. */
    readonly tab: string;
    readonly content: PageContent<C>;
  };

/** A record's page; it changes by itself when its record does. */
type RecordPageModel<C> = Watch<RecordPageState<C>> & {
  /** Another tab, or a kit with other parts: with each render is fine. Tells no one: who calls it reads the state. */
  update(kit: ViewKit<C>, options: RecordPageOptions<C>): void;
  /** Goes to a tab: its path. */
  openTab(key: string): void;
};

const pending = { kind: 'pending' } as const;
const missing = { kind: 'missing' } as const;

const loading: Watch<DataState<unknown>> = {
  state: () => ({ data: undefined, isPending: true, error: null }),
  subscribe: () => () => {},
};

/**
 * A record's page: its header (the title, its choices with tones as badges, "Edit", "Delete" and the actions; the
 * module's `subtitle` below), then tabs: "Overview" (its fields) and the module's; without any, one per entity whose
 * records point to it (their list; "New" there sets this record) and per link (the other records). A page of the app's
 * own gets the loaded record instead.
 */
function createRecordPage<C>(kit: ViewKit<C>, options: RecordPageOptions<C>): RecordPageModel<C> {
  const loaded = createSwitch<DataState<unknown>>(loading);
  const keepState = createKept<RecordPageState<C>>();

  let current = { kit, options };

  const update = (nextKit: ViewKit<C>, nextOptions: RecordPageOptions<C>) => {
    const { cache, data } = nextKit;
    const { entity, id } = nextOptions;

    current = { kit: nextKit, options: nextOptions };
    loaded.to([cache, data, entity, id], () => cache.watch(recordQuery(data, entity, id)));
  };

  update(kit, options);

  return {
    update,
    state: () => {
      const { kit, options } = current;
      const { data: record, isPending } = loaded.state();

      if (isPending) {
        return pending;
      }

      if (record === undefined) {
        return missing;
      }

      return keepState(
        [kit, record, options.module, options.entity, options.page, options.id, options.tab],
        () => stateOf(kit, options, record as AnyRecord),
      );
    },
    subscribe: loaded.subscribe,
    openTab: (key) => {
      const { kit: { router }, options: { module, id } } = current;

      router.navigate(pathFrom(module, id, key === OVERVIEW ? undefined : key));
    },
  };
}

function stateOf<C>(kit: ViewKit<C>, options: RecordPageOptions<C>, record: AnyRecord): RecordPageState<C> {
  const { entity, page } = options;
  const { texts } = kit;

  if (page.component !== undefined) {
    return { kind: 'own', content: kit.showRecord(page.component, record) };
  }

  const fieldOf = (view: FieldViewOf<C>) => shownField(kit, entity, view, record);

  const badges = Object.entries(entity.fields).flatMap(([path, field]) =>
    field.kind === 'choice' && field.tones !== undefined ? [path] : []
  );
  const tabs = tabsOf(kit, options);
  const shown = tabs.find((each) => each.key === options.tab);

  return {
    kind: 'page',
    title: recordTitle(entity, record),
    badges: badges.map(fieldOf),
    subtitle: page.subtitle.filter((view) => !isEmpty(readPath(record, pathOfView(view)))).map(fieldOf),
    actions: actionsOf(kit, options, record),
    tabs: [
      { key: OVERVIEW, label: texts.kit('overview') },
      ...tabs.map(({ key, label, icon }) => ({ key, label, icon })),
    ],
    tab: shown?.key ?? OVERVIEW,
    content: shown === undefined ? overviewOf(kit, options, record, fieldOf) : shown.contentOf(record),
  };
}

function actionsOf<C>(
  { texts, flows, router }: ViewKit<C>,
  { module, entity, page }: RecordPageOptions<C>,
  record: AnyRecord,
): readonly PageAction[] {
  const actionOf = (action: AnyAction): PageAction => ({
    key: action.name,
    label: actionLabel(texts, action),
    disabled: !isAllowed(action, record),
    run: async () => {
      await flows.run(action, [record]);
    },
  });

  return [
    {
      key: 'edit',
      label: texts.kit('edit'),
      icon: 'edit',
      disabled: record.can['edit'] === false,
      run: async () => {
        await flows.edit(entity, record);
      },
    },
    {
      key: 'delete',
      label: texts.kit('delete'),
      icon: 'remove',
      disabled: record.can['remove'] === false,
      run: async () => {
        if (await flows.remove(entity, [record])) {
          router.navigate(pathFrom(module));
        }
      },
    },
    ...page.actions.map(actionOf),
  ];
}

// The record's fields as labels and values, an empty one as "–"; or the app's own overview.
function overviewOf<C>(
  kit: ViewKit<C>,
  { entity, page }: RecordPageOptions<C>,
  record: AnyRecord,
  fieldOf: (view: FieldViewOf<C>) => ShownField<C>,
): PageContent<C> {
  const { fields = fieldPaths(entity).filter((path) => path !== entity.title) } = page;

  if (!isViews<C>(fields)) {
    return { kind: 'own', content: kit.showRecord(fields, record) };
  }

  return {
    kind: 'fields',
    fields: fields.map((view) => {
      const field = fieldOf(view);

      return typeof view === 'string' && isEmpty(readPath(record, view)) ? { ...field, value: kit.show('–') } : field;
    }),
  };
}

const isViews = <C>(fields: object): fields is readonly FieldViewOf<C>[] => Array.isArray(fields);

type TabModel<C> = PageTab<C> & { readonly contentOf: (record: AnyRecord) => PageContent<C> };

// The page's tabs: the module's in their order, else one per relation that points to the entity.
function tabsOf<C>(kit: ViewKit<C>, { entity, page }: RecordPageOptions<C>): readonly TabModel<C>[] {
  const { texts } = kit;

  if (page.tabs === undefined) {
    const keys = new Set<string>([OVERVIEW]);

    return kit.relationsTo(entity).map((relation) => {
      const tab = relationTab(kit, relation);
      // A key that is taken (two relations of one entity): with the relation's field.
      const key = keys.has(tab.key) ? `${tab.key}-${relation.field}` : tab.key;

      keys.add(key);

      return { ...tab, key };
    });
  }

  return Object.entries(page.tabs).map(([key, tab]) => {
    const label = texts.app(textKey(entity.name, key));
    const subtitleOf = (record: AnyRecord) =>
      texts.app(textKey(entity.name, key, 'subtitle'), { title: recordTitle(entity, record) }) ?? undefined;

    if (isListTab<C>(tab)) {
      const module = kit.moduleOf(tab.entity);
      const list = { ...completeList(tab.entity, module?.list), ...tab.list };
      const title = label ?? texts.entity(tab.entity, true);

      return {
        key,
        label: title,
        icon: module?.icon,
        contentOf: (record) => ({
          kind: 'list',
          list: { ...list, entity: tab.entity, where: tab.where(record), title, subtitle: subtitleOf(record) },
        }),
      };
    }

    if (isRelatedTab<C>(tab)) {
      const relation = kit.relationsTo(entity).find((each) => each.entity === tab.entity);

      if (relation !== undefined) {
        return { ...relationTab(kit, relation, { tab, label, subtitleOf }), key };
      }
    }

    return {
      key,
      label: texts.label(entity.name, key),
      contentOf: (record) => ({ kind: 'own', content: kit.showRecord(tab, record) }),
    };
  });
}

const isListTab = <C>(tab: object): tab is ListTabView<C> => 'kind' in tab && tab.kind === 'list';

const isRelatedTab = <C>(tab: object): tab is RelatedTabView<C> => 'kind' in tab && tab.kind === 'related';

type RelationView<C> = {
  readonly tab: RelatedTabView<C>;
  readonly label: string | null;
  readonly subtitleOf: (record: AnyRecord) => string | undefined;
};

// The records that point to this one by a relation field ("New" sets it), or a link's other records.
function relationTab<C>(kit: ViewKit<C>, { entity, field }: Relation, view?: RelationView<C>): TabModel<C> {
  const sides: readonly string[] = entity.link ?? [];
  const side = sides.find((each) => each !== field);
  // What the tab shows and opens: a link's other side, else the entity itself.
  const target = side === undefined ? entity : (entity.fields[side]?.target?.() ?? entity);
  const module = kit.moduleOf(target);
  const listed = completeList(entity, kit.moduleOf(entity)?.list);
  const label = view?.label ?? kit.texts.entity(target, true);

  const columns = view?.tab.list.columns
    ?? (side === undefined
      ? listed.columns
      : [side, ...Object.keys(entity.fields).filter((key) => !sides.includes(key))]);

  // A link's row opens the other record.
  const open = (row: AnyRecord) => {
    const path = side === undefined ? undefined : pathOfRecord(kit, target, String(row[side]));

    if (path !== undefined) {
      kit.router.navigate(path);
    }
  };

  const { group, hidden = listed.hidden, sort, detail = listed.detail, ...rest } = view?.tab.list ?? {};
  // Every record's own: this one, and the group it is shown in.
  const implied = new Set([field, group]);

  const list = {
    ...rest,
    entity,
    group,
    detail,
    columns: columns.filter((each) => !implied.has(pathOfView(each))),
    hidden,
    title: label,
    sort: sort ?? relationSort(entity, listed.sort),
    ...(side === undefined ? {} : { open }),
  };

  return {
    key: module?.key ?? target.name,
    label,
    icon: module?.icon,
    contentOf: (record) => ({
      kind: 'list',
      list: {
        ...list,
        where: { [field]: record.id },
        fixed: { [field]: record.id },
        subtitle: view?.subtitleOf(record),
      },
    }),
  };
}

type ListSort = { readonly field: string; readonly direction: SortDirection };

// A list's sort in a tab: the entity's own, its module's; none for one with an order of its own.
function relationSort(entity: AnyEntity, listed: ListSort | undefined): ListSort | undefined {
  if (entity.order !== undefined) {
    return undefined;
  }

  const field = entity.sort ?? (entity.file ? 'uploadedAt' : undefined);

  return field === undefined ? listed : { field, direction: 'asc' };
}
