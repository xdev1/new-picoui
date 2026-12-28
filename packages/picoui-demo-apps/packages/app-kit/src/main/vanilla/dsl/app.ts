import type { AnyEntity, AppTexts, BaseRecord, DomainSpec, WhereOf } from '../../api/index.js';
import type { RelatedOption, TabOption } from '../../dsl/app.js';
import { createDefinitions } from '../../dsl/app.js';
import type {
  AnyModule,
  AppIcon,
  AppSpec,
  EntityModuleSpec,
  EntityModuleView,
  ListTabSpec,
  PageModuleSpec,
  RelatedListView,
  RelatedTabSpec,
  TabListView,
  ViewComponent,
  ViewContent,
} from '../api/index.js';

export { defineApp, entityModule, listOf, page, related };

// Here are only the types of an app's description without a framework; what each does is in
// `../../dsl/app.ts`.

const isComponent = (value: object) => typeof value === 'function';

const definitions = /* @__PURE__ */ createDefinitions<ViewContent>(isComponent);

/**
 * An entity's module: how it shows its list, its form and its record page. Each place is left out
 * (the kit's choice), described, or a component of the app's; without a view, all of it is the
 * kit's (`{ boards: board }` is the same).
 */
function entityModule<E extends AnyEntity>(entity: E, view: EntityModuleView<E> = {}): EntityModuleSpec {
  return definitions.entityModule(entity, view as Parameters<typeof definitions.entityModule>[1]);
}

/** A record page's tab that lists the records of another entity, found by a query of the record. */
function listOf<E extends AnyEntity>(
  entity: E,
  where: (record: BaseRecord) => WhereOf<E>,
  list: TabListView<E> = {},
): ListTabSpec {
  return definitions.listOf(entity, where, list as TabOption<ViewContent>);
}

/**
 * A record page's tab of the records of an entity that point to this record ("New" there sets it),
 * or of a link's other records, with a list of its own; without one, the entity itself is the tab.
 * What the list leaves out is as in the entity's module.
 */
function related<E extends AnyEntity>(entity: E, list: RelatedListView<E> = {}): RelatedTabSpec {
  return definitions.related(entity, list as RelatedOption<ViewContent>);
}

/** A page of the app's own, with its icon and the pages below it (`users`: `#/settings/users`). */
function page(
  component: ViewComponent,
  options: { readonly icon?: AppIcon; readonly pages?: Readonly<Record<string, ViewComponent>> } = {},
): PageModuleSpec {
  return definitions.page(component, options);
}

type AppOptions = {
  /** The app's business: its entities and rules (`defineDomain()`). */
  readonly domain: DomainSpec;
  /** The app's name, in its header. */
  readonly title: string;
  readonly icon?: AppIcon;
  /** The start page; without it, the first module. */
  readonly home?: PageModuleSpec | ViewComponent;
  /**
   * The modules by their path (`meetings`: `#/meetings`), in the order of the header: an entity's,
   * or a page of the app's own; the entity or the component alone without more to say.
   */
  readonly modules: Readonly<Record<string, AnyModule | AnyEntity | ViewComponent>>;
  /** The app's English texts (see `AppTexts`). */
  readonly texts?: AppTexts;
};

/**
 * The app: its modules on its domain, from which the routes, the header and the pages follow.
 * Checks that the modules show entities of the domain, and that a tab's records point to the
 * record. Its components are functions or custom elements (`ViewComponent`); an app in React has a
 * `defineApp` of its own, in `app-kit/react`.
 */
function defineApp(options: AppOptions): AppSpec {
  return definitions.defineApp(options);
}
