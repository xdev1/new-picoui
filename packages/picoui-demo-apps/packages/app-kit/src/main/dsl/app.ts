import type { AnyAction, AnyEntity, AppTexts, BaseRecord, DomainSpec, SortDirection } from '../api/index.js';
import type { AnyModuleOf, AppSpecOf, EntityModuleOf, PageModuleOf } from '../app/app-spec.js';
import { groupTargetOf, relationsTo } from '../shared/model.js';
import { isEntity, isList } from '../shared/utils.js';
import type {
  FieldViewOf,
  ListActionView,
  ListTabView,
  RecordPageView,
  RelatedListOf,
  RelatedTabView,
} from '../shared/views.js';
import { OVERVIEW } from '../shared/views.js';

export type { Definitions, ListOption, RelatedOption, TabOption };
export { createDefinitions };

// The places of a description as an app writes them, for any stack. An `object` is a component of the app's.

type ListDetails<C> = {
  readonly columns?: readonly FieldViewOf<C>[];
  readonly hidden?: readonly string[];
  readonly sort?: string | Readonly<Record<string, SortDirection>>;
  readonly detail?: readonly FieldViewOf<C>[];
};

type TabDetails<C> = ListDetails<C> & { readonly actions?: readonly ListActionView[] };

type RelatedDetails<C> = TabDetails<C> & {
  readonly group?: string;
  readonly numbered?: boolean;
  readonly sum?: string;
};

/** A list: its columns alone, or its details. */
type ListOption<C> = readonly FieldViewOf<C>[] | ListDetails<C>;

/** A list in a record page's tab, likewise. */
type TabOption<C> = readonly FieldViewOf<C>[] | TabDetails<C>;

/** A tab's list of the records that point to the page's, likewise. */
type RelatedOption<C> = readonly FieldViewOf<C>[] | RelatedDetails<C>;

/** A record's page: its overview's fields alone, or its details. */
type RecordPageOption<C> = readonly FieldViewOf<C>[] | {
  readonly subtitle?: readonly FieldViewOf<C>[];
  readonly fields?: readonly FieldViewOf<C>[] | object;
  readonly actions?: readonly AnyAction[];
  readonly tabs?: Readonly<Record<string, object>>;
};

type EntityModuleOption<C> = {
  readonly icon?: string | C;
  readonly list?: ListOption<C> | object;
  readonly form?: object;
  readonly page?: RecordPageOption<C> | object;
};

type PageOption<C> = { readonly icon?: string | C; readonly pages?: Readonly<Record<string, object>> };

type AppOption<C> = {
  readonly domain: DomainSpec;
  readonly title: string;
  readonly icon?: string | C;
  readonly home?: PageModuleOf<C> | object;
  readonly modules: Readonly<Record<string, AnyModuleOf<C> | object>>;
  readonly texts?: AppTexts;
};

/** What describes an app; a stack exports each with the types of its components. */
type Definitions<C> = {
  defineApp(options: AppOption<C>): AppSpecOf<C>;
  entityModule(entity: AnyEntity, view?: EntityModuleOption<C>): EntityModuleOf<C>;
  listOf(
    entity: AnyEntity,
    where: (record: BaseRecord) => Readonly<Record<string, unknown>>,
    list?: TabOption<C>,
  ): ListTabView<C>;
  page(component: object, options?: PageOption<C>): PageModuleOf<C>;
  related(entity: AnyEntity, list?: RelatedOption<C>): RelatedTabView<C>;
};

/**
 * What describes an app in a stack: each form an app may write becomes the one the kit reads. Only the stack knows
 * what a component is (`isComponent`).
 */
function createDefinitions<C>(isComponent: (value: object) => boolean): Definitions<C> {
  const entityModule: Definitions<C>['entityModule'] = (entity, view = {}) => {
    const { icon, list = {}, form, page = {} } = view;

    return Object.freeze({
      kind: 'entity',
      entity,
      ...(icon === undefined ? {} : { icon }),
      list: isComponent(list) ? { component: list } : listSpec(list as ListOption<C>),
      form: form ?? editedFields(entity),
      page: isComponent(page)
        ? { component: page, subtitle: [], actions: [] }
        : recordPageSpec(page as RecordPageOption<C>),
    });
  };

  const page: Definitions<C>['page'] = (component, options = {}) =>
    Object.freeze({ kind: 'page', component, pages: {}, ...options });

  const pageSpec = (home: object) => (isComponent(home) ? page(home) : home as PageModuleOf<C>);

  const moduleSpec = (module: object): AnyModuleOf<C> => {
    if (isEntity(module)) {
      return entityModule(module);
    }

    return isComponent(module) ? page(module) : module as AnyModuleOf<C>;
  };

  return {
    entityModule,
    page,
    listOf: (entity, where, list = {}) => Object.freeze({ kind: 'list', entity, list: listSpec(list), where }),
    related: relatedSpec,
    defineApp: (options) => {
      const app: AppSpecOf<C> = Object.freeze({
        kind: 'app',
        domain: options.domain,
        title: options.title,
        modules: Object.fromEntries(Object.entries(options.modules).map(([key, module]) => [key, moduleSpec(module)])),
        texts: options.texts ?? {},
        ...(options.icon === undefined ? {} : { icon: options.icon }),
        ...(options.home === undefined ? {} : { home: pageSpec(options.home) }),
      });

      for (const [path, module] of Object.entries(app.modules)) {
        if (module.kind === 'entity') {
          checkModule(app.domain, path, module);
        }
      }

      return app;
    },
  };
}

const editedFields = (entity: AnyEntity) =>
  Object.entries(entity.fields).flatMap(([key, field]) => (field.computed || field.readOnly ? [] : [key]));

const relatedSpec = <C>(entity: AnyEntity, list: RelatedOption<C> = {}): RelatedTabView<C> =>
  Object.freeze({ kind: 'related', entity, list: listSpec(list) });

// A list as the kit reads it: its columns alone are its `columns`, a sort's name is ascending.
function listSpec<C>(view: RelatedOption<C>): RelatedListOf<FieldViewOf<C>> {
  if (isList(view)) {
    return { columns: view as readonly FieldViewOf<C>[] };
  }

  const { sort, ...rest } = view as RelatedDetails<C>;
  const [first] = typeof sort === 'string' ? [[sort, 'asc'] as const] : Object.entries(sort ?? {});

  return {
    ...rest,
    ...(first === undefined ? {} : { sort: { field: first[0], direction: first[1] } }),
  };
}

function recordPageSpec<C>(view: RecordPageOption<C>): RecordPageView<C> {
  const { subtitle = [], fields, actions = [], tabs } = isList(view)
    ? { fields: view }
    : view as Exclude<RecordPageOption<C>, readonly unknown[]>;

  return {
    subtitle,
    actions,
    ...(fields === undefined ? {} : { fields }),
    ...(tabs === undefined ? {} : {
      tabs: Object.fromEntries(
        Object.entries(tabs).map(([key, tab]) => [key, isEntity(tab) ? relatedSpec<C>(tab) : tab]),
      ),
    }),
  };
}

function checkModule<C>(domain: DomainSpec, path: string, { entity, page }: EntityModuleOf<C>): void {
  const shown = [entity, ...page.actions.flatMap((action) => action.changes)];

  for (const [key, tab] of Object.entries(page.tabs ?? {})) {
    if (key === OVERVIEW) {
      throw new Error(`A tab of "${entity.name}" is named "${key}": say what it shows by the page's \`fields\`.`);
    }

    if (isEntityTab(tab)) {
      shown.push(tab.entity, ...(tab.list.actions ?? []).flatMap((view) => actionOf(view).changes));

      if (tab.kind === 'related' && !relationsTo(domain, entity).some((relation) => relation.entity === tab.entity)) {
        throw new Error(`The tab "${key}" of "${entity.name}": "${tab.entity.name}" does not point to it.`);
      }

      if (tab.kind === 'related') {
        checkGroups(`The tab "${key}" of "${entity.name}"`, entity, tab);
      }
    }
  }

  const lost = shown.find((each) => !domain.entities.includes(each));

  if (lost !== undefined) {
    throw new Error(`The module "${path}": the entity "${lost.name}" is not one of the domain's.`);
  }
}

const actionOf = (view: ListActionView) => ('action' in view ? view.action : view);

// The groups of a tab's list: its records and those of the groups have an order of their own within the page's record.
function checkGroups<C>(place: string, parent: AnyEntity, { entity, list: { group, sum } }: RelatedTabView<C>): void {
  const parentOf = (each: AnyEntity | undefined) => each?.fields[each.order ?? '']?.target?.();

  if (group !== undefined) {
    if (parentOf(entity) !== parent || parentOf(groupTargetOf(entity, group)) !== parent) {
      throw new Error(
        `${place}: groups by "${group}" need an \`order\` within "${parent.name}", of "${entity.name}" and of its "${group}".`,
      );
    }
  }

  if (sum !== undefined && group === undefined) {
    throw new Error(`${place}: a \`sum\` shows in the groups' headers; there is no \`group\`.`);
  }
}

const isEntityTab = <C>(tab: object | ListTabView<C> | RelatedTabView<C>): tab is ListTabView<C> | RelatedTabView<C> =>
  'kind' in tab && 'entity' in tab;
