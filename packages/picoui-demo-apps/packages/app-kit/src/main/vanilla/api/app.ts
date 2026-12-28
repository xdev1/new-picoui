import type { I18nAdapter, IconContent, Theme } from 'picoui';

import type { AnyEntity, DataProvider, FileStore, SavedFilterStore, UserProvider } from '../../api/index.js';
import type { AnyModuleOf, AppSpecOf, EntityModuleOf, PageModuleOf } from '../../app/app-spec.js';
import type {
  EntityModuleViewOf,
  FieldViewIn,
  FormLayoutIn,
  ListActionOf,
  ListViewIn,
  PageViewOf,
  RecordTabProps,
  RelatedListViewIn,
  TabListViewIn,
} from '../../shared/typed-views.js';
import type { ListTabView, RelatedTabView } from '../../shared/views.js';
import type { ViewComponent, ViewContent } from './content.js';
import type { FormContentProps } from './form.js';

export type {
  AnyModule,
  AppIcon,
  AppPorts,
  AppSpec,
  EntityModuleSpec,
  EntityModuleView,
  FieldView,
  FormLayout,
  ListAction,
  ListTabSpec,
  ListView,
  PageModuleSpec,
  PageView,
  RecordTab,
  RecordTabProps,
  RelatedListView,
  RelatedTabSpec,
  TabListView,
};

/**
 * An icon: a CSS image (`url(…)` of an SVG, drawn in the color of its place), or a framework's (a
 * template of Lit's).
 */
type AppIcon = IconContent;

/**
 * A field where it is shown: its path, or its path and what the app shows of the record instead
 * (`render`).
 */
type FieldView<E extends AnyEntity> = FieldViewIn<E, ViewContent>;

/** A form's fields in their order; an array of several is one row, with sections and tabs (`FormLayoutIn`). */
type FormLayout<E extends AnyEntity> = FormLayoutIn<E, ViewContent>;

/**
 * A list: its columns alone, or its columns, the hidden ones, its sort and an expanded row's
 * fields.
 */
type ListView<E extends AnyEntity> = ListViewIn<E, ViewContent>;

/** An action on a list's records: itself, or with how it shows. */
type ListAction<E extends AnyEntity> = ListActionOf<E>;

/** A list in a record page's tab: like a module's, with actions. */
type TabListView<E extends AnyEntity> = TabListViewIn<E, ViewContent>;

/**
 * A tab's list of the records that point to the page's: in groups and numbered, where they have an
 * order.
 */
type RelatedListView<E extends AnyEntity> = RelatedListViewIn<E, ViewContent>;

/** A record page's tab of the records of an entity (or a link) that point to this record. */
type RelatedTabSpec = RelatedTabView<ViewContent>;

/** A record page's tab that lists the records of another entity a query of the record finds. */
type ListTabSpec = ListTabView<ViewContent>;

/**
 * A record page's tab: the records of an entity that point to this one (the entity, or `related()`
 * with its columns), a list of another entity by a query (`listOf()`), or a component of the app's.
 */
type RecordTab<E extends AnyEntity> = AnyEntity | RelatedTabSpec | ListTabSpec | ViewComponent<RecordTabProps<E>>;

/**
 * A module's record page: its overview's fields alone, or its subtitle, its overview, its actions
 * and its tabs.
 */
type PageView<E extends AnyEntity> = PageViewOf<E, ViewContent, ViewComponent<RecordTabProps<E>>, RecordTab<E>>;

/**
 * How a module shows an entity: its list, its form, its record page, each left out, described or a
 * component.
 */
type EntityModuleView<E extends AnyEntity> = EntityModuleViewOf<
  E,
  ViewContent,
  AppIcon,
  ViewComponent,
  ViewComponent<FormContentProps<E['fields']>>,
  PageView<E> | ViewComponent<RecordTabProps<E>>
>;

/** An entity's module (`entityModule()`): its list and its record pages. */
type EntityModuleSpec = EntityModuleOf<ViewContent>;

/** A page of the app's own (`page()`), with the pages below it by their path. */
type PageModuleSpec = PageModuleOf<ViewContent>;

type AnyModule = AnyModuleOf<ViewContent>;

/** The app (`defineApp()`): its domain, its start page, its modules by their path, its texts. */
type AppSpec = AppSpecOf<ViewContent>;

/** The app and its ports. */
type AppPorts = {
  /** The app's definition (`defineApp()`). */
  app: AppSpec;
  /** The backend. */
  data: DataProvider;
  /** The files' port. */
  files?: FileStore;
  /** The current user's port. */
  user?: UserProvider;
  /** The port of the lists' saved filters; without one, no filter is saved. */
  savedFilters?: SavedFilterStore;
  /** The texts: the kit's, the app's, picoui's. Without one, English. */
  i18n?: I18nAdapter;
  /** picoui's theme; without one, the provider's around, else the default. */
  theme?: Theme;
};
