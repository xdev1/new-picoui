import type { ComponentType } from 'react';

import type { AnyEntity, AppTexts, BaseRecord, DomainSpec, SortDirection, WhereOf } from '../../api/index.js';
import { relationsTo } from '../../shared/model.js';
import { isComponent, isEntity, isList } from '../../shared/utils.js';
import type {
  AnyModule,
  AppIcon,
  AppSpec,
  EntityModuleSpec,
  EntityModuleView,
  FieldViewSpec,
  ListSpec,
  ListTabSpec,
  ListView,
  PageModuleSpec,
  PageView,
  RecordTabProps,
  RelatedTabSpec,
} from '../api/index.js';
import { OVERVIEW } from '../shared/views.js';

export { defineApp, entityModule, listOf, page, related };

/**
 * An entity's module: how it shows its list, its form and its record page. Each place is left out (the kit's choice),
 * described, or a component of the app's; without a view, all of it is the kit's (`{ boards: board }` is the same).
 */
function entityModule<E extends AnyEntity>(entity: E, view: EntityModuleView<E> = {}): EntityModuleSpec {
  const { icon, list = {}, form, page = {} } = view;

  return Object.freeze({
    kind: 'entity',
    entity,
    ...(icon === undefined ? {} : { icon }),
    list: isComponent(list) ? { component: list as ComponentType } : listSpec(list as ListView<E>),
    form: (form ?? editedFields(entity)) as EntityModuleSpec['form'],
    page: pageSpec(page),
  });
}

const editedFields = (entity: AnyEntity) =>
  Object.entries(entity.fields).flatMap(([key, field]) => (field.computed || field.readOnly ? [] : [key]));

// A list as the kit reads it: its columns alone are its `columns`, a sort's name is ascending.
function listSpec<E extends AnyEntity>(view: ListView<E>): ListSpec {
  if (isList(view)) {
    return { columns: view as readonly FieldViewSpec[] };
  }

  const { columns, hidden, sort } = view;
  const [first] = typeof sort === 'string' ? [[sort, 'asc'] as const] : Object.entries(sort ?? {});

  return {
    ...(columns === undefined ? {} : { columns: columns as readonly FieldViewSpec[] }),
    ...(hidden === undefined ? {} : { hidden }),
    ...(first === undefined ? {} : { sort: { field: first[0], direction: first[1] as SortDirection } }),
  };
}

function pageSpec<E extends AnyEntity>(
  view: PageView<E> | ComponentType<RecordTabProps<E>>,
): EntityModuleSpec['page'] {
  type Spec = EntityModuleSpec['page'];

  if (isComponent(view)) {
    return { component: view as NonNullable<Spec['component']>, subtitle: [], actions: [] };
  }

  const { subtitle = [], fields, actions = [], tabs } = isList(view)
    ? { fields: view }
    : view as Exclude<PageView<E>, readonly unknown[]>;

  return {
    subtitle: subtitle as Spec['subtitle'],
    actions,
    ...(fields === undefined ? {} : { fields: fields as NonNullable<Spec['fields']> }),
    ...(tabs === undefined ? {} : {
      tabs: Object.fromEntries(
        Object.entries(tabs).map(([key, tab]) => [key, isEntity(tab) ? related(tab) : tab]),
      ) as NonNullable<Spec['tabs']>,
    }),
  };
}

/** A record page's tab that lists the records of another entity, found by a query of the record. */
function listOf<E extends AnyEntity>(
  entity: E,
  where: (record: BaseRecord) => WhereOf<E>,
  list: ListView<E> = {},
): ListTabSpec {
  return Object.freeze({ kind: 'list', entity, list: listSpec(list), where });
}

/**
 * A record page's tab of the records of an entity that point to this record ("New" there sets it), or of a link's
 * other records, with a list of its own; without one, the entity itself is the tab. What the list leaves out is as in
 * the entity's module.
 */
function related<E extends AnyEntity>(entity: E, list: ListView<E> = {}): RelatedTabSpec {
  return Object.freeze({ kind: 'related', entity, list: listSpec(list) });
}

/** A page of the app's own, with its icon and the pages below it (`users`: `#/settings/users`). */
function page(
  component: ComponentType,
  options: { readonly icon?: AppIcon; readonly pages?: Readonly<Record<string, ComponentType>> } = {},
): PageModuleSpec {
  return Object.freeze({ kind: 'page', component, pages: {}, ...options });
}

const pageOf = (home: PageModuleSpec | ComponentType): PageModuleSpec =>
  isComponent(home) ? page(home as ComponentType) : home as PageModuleSpec;

const moduleSpec = (module: ModuleOption): AnyModule =>
  isEntity(module) ? entityModule(module) : isComponent(module) ? page(module as ComponentType) : module as AnyModule;

/** A module: an entity's, or a page of the app's own; the entity or the component alone without more to say. */
type ModuleOption = AnyModule | AnyEntity | ComponentType;

type AppOptions = {
  /** The app's business: its entities and rules (`defineDomain()`). */
  readonly domain: DomainSpec;
  /** The app's name, in its header. */
  readonly title: string;
  readonly icon?: AppIcon;
  /** The start page; without it, the first module. */
  readonly home?: PageModuleSpec | ComponentType;
  /** The modules by their path (`meetings`: `#/meetings`), in the order of the header. */
  readonly modules: Readonly<Record<string, ModuleOption>>;
  /** The app's English texts (see `AppTexts`). */
  readonly texts?: AppTexts;
};

/**
 * The app: its modules on its domain, from which the routes, the header and the pages follow. Checks that the modules
 * show entities of the domain, and that a tab's records point to the record.
 */
function defineApp(options: AppOptions): AppSpec {
  const app: AppSpec = Object.freeze({
    kind: 'app',
    domain: options.domain,
    title: options.title,
    modules: Object.fromEntries(Object.entries(options.modules).map(([key, module]) => [key, moduleSpec(module)])),
    texts: options.texts ?? {},
    ...(options.icon === undefined ? {} : { icon: options.icon }),
    ...(options.home === undefined ? {} : { home: pageOf(options.home) }),
  });

  for (const [path, module] of Object.entries(app.modules)) {
    if (module.kind === 'entity') {
      checkModule(app.domain, path, module);
    }
  }

  return app;
}

function checkModule(domain: DomainSpec, path: string, { entity, page }: EntityModuleSpec): void {
  const shown = [entity, ...page.actions.flatMap((action) => action.changes)];

  for (const [key, tab] of Object.entries(page.tabs ?? {})) {
    if (key === OVERVIEW) {
      throw new Error(`A tab of "${entity.name}" is named "${key}": say what it shows by the page's \`fields\`.`);
    }

    if ('kind' in tab) {
      shown.push(tab.entity);

      if (tab.kind === 'related' && !relationsTo(domain, entity).some((relation) => relation.entity === tab.entity)) {
        throw new Error(`The tab "${key}" of "${entity.name}": "${tab.entity.name}" does not point to it.`);
      }
    }
  }

  const lost = shown.find((each) => !domain.entities.includes(each));

  if (lost !== undefined) {
    throw new Error(`The module "${path}": the entity "${lost.name}" is not one of the domain's.`);
  }
}
