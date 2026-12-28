import type { ComponentType, ReactElement, ReactNode } from 'react';

import type { DomainSpec } from '../../api/domain.js';
import type { AnyAction, AnyEntity, BaseRecord } from '../../api/entity.js';
import type { AppTexts } from '../../api/texts.js';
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
import type { LayoutOf, ListTabView, ListViewOf, RelatedTabView } from '../../shared/views.js';
import type { FormContentProps, FormLayoutSpec } from './form.js';

export type {
  AnyModule,
  AppIcon,
  AppSpec,
  EntityModuleSpec,
  EntityModuleView,
  FieldView,
  FieldViewSpec,
  FormLayout,
  ListAction,
  ListSpec,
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

/** An icon: a CSS image (`url(…)` of an SVG, drawn in the color of its place), or an element. */
type AppIcon = string | ReactElement;

/** A field where it is shown: its path, or its path and what the app shows of the record instead (`render`). */
type FieldView<E extends AnyEntity> = FieldViewIn<E, ReactNode>;

/** A `FieldView` of any entity. */
type FieldViewSpec = string | {
  readonly field: string;
  render(record: BaseRecord & Readonly<Record<string, unknown>>): ReactNode;
};

/** A form's fields in their order; an array of several is one row, with sections and tabs (`FormLayoutIn`). */
type FormLayout<E extends AnyEntity> = FormLayoutIn<E, ReactNode>;

/** A list: its columns alone, or its columns, the hidden ones, its sort and an expanded row's fields. */
type ListView<E extends AnyEntity> = ListViewIn<E, ReactNode>;

/** An action on a list's records: itself, or with how it shows. */
type ListAction<E extends AnyEntity> = ListActionOf<E>;

/** A list in a record page's tab: like a module's, with actions. */
type TabListView<E extends AnyEntity> = TabListViewIn<E, ReactNode>;

/** A tab's list of the records that point to the page's: in groups and numbered, where they have an order. */
type RelatedListView<E extends AnyEntity> = RelatedListViewIn<E, ReactNode>;

/** A list of any entity as the kit reads it; what is not there is the kit's choice. */
type ListSpec = ListViewOf<FieldViewSpec>;

/**
 * A record page's tab: the records of an entity that point to this one (the entity, or `related()` with its columns), a
 * list of another entity by a query (`listOf()`), or a component of the app's.
 */
type RecordTab<E extends AnyEntity> = AnyEntity | RelatedTabSpec | ListTabSpec | ComponentType<RecordTabProps<E>>;

/** A record page's tab of the records of an entity (or a link) that point to this record. */
type RelatedTabSpec = RelatedTabView<ReactNode>;

/** A record page's tab that lists the records of another entity a query of the record finds. */
type ListTabSpec = ListTabView<ReactNode>;

/** A module's record page: its overview's fields alone, or its subtitle, its overview, its actions and its tabs. */
type PageView<E extends AnyEntity> = PageViewOf<E, ReactNode, ComponentType<RecordTabProps<E>>, RecordTab<E>>;

/** How a module shows an entity: its list, its form, its record page, each left out, described or a component. */
type EntityModuleView<E extends AnyEntity> = EntityModuleViewOf<
  E,
  ReactNode,
  AppIcon,
  ComponentType,
  ComponentType<FormContentProps<E['fields']>>,
  PageView<E> | ComponentType<RecordTabProps<E>>
>;

type RecordComponent = ComponentType<{ readonly record: never }>;

/** An entity's module (`entityModule()`): its list and its record pages. */
type EntityModuleSpec = {
  readonly kind: 'entity';
  readonly entity: AnyEntity;
  readonly icon?: AppIcon;
  readonly list: ListSpec & { readonly component?: ComponentType };
  readonly form: FormLayoutSpec | ComponentType<FormContentProps<never>>;
  readonly page: {
    readonly component?: RecordComponent;
    readonly subtitle: readonly FieldViewSpec[];
    readonly fields?: LayoutOf<FieldViewSpec> | RecordComponent;
    readonly actions: readonly AnyAction[];
    readonly tabs?: Readonly<Record<string, RecordComponent | ListTabSpec | RelatedTabSpec>>;
  };
};

/** A page of the app's own (`page()`), with the pages below it by their path. */
type PageModuleSpec = {
  readonly kind: 'page';
  readonly component: ComponentType;
  readonly icon?: AppIcon;
  readonly pages: Readonly<Record<string, ComponentType>>;
};

type AnyModule = EntityModuleSpec | PageModuleSpec;

/** The app (`defineApp()`): its domain, its start page, its modules by their path, its texts. */
type AppSpec = {
  readonly kind: 'app';
  /** Its business (`defineDomain()`). */
  readonly domain: DomainSpec;
  readonly title: string;
  readonly icon?: AppIcon;
  readonly home?: PageModuleSpec;
  readonly modules: Readonly<Record<string, AnyModule>>;
  readonly texts: AppTexts;
};
