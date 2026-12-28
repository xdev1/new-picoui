import type { ComponentType, ReactElement, ReactNode } from 'react';

import type { DomainSpec } from '../../api/domain.js';
import type { ActionSpec, AnyAction, AnyEntity, BaseRecord, RecordOf, SortDirection } from '../../api/entity.js';
import type { FieldPath } from '../../api/fields.js';
import type { AppTexts } from '../../api/texts.js';
import type { FormBindings, FormContentProps, FormLayoutSpec } from './form.js';

export type {
  AnyModule,
  AppIcon,
  AppSpec,
  EntityModuleSpec,
  EntityModuleView,
  FieldView,
  FieldViewSpec,
  FormLayout,
  ListSpec,
  ListTabSpec,
  ListView,
  PageModuleSpec,
  PageView,
  RecordTab,
  RecordTabProps,
  RelatedTabSpec,
};

/** An icon: a CSS image (`url(…)` of an SVG, drawn in the color of its place), or an element. */
type AppIcon = string | ReactElement;

type Editable<E extends AnyEntity> = {
  [K in keyof E['fields'] & string]: E['fields'][K] extends { readonly computed: false } ? K : never;
}[keyof E['fields'] & string];

/**
 * A field where it is shown (a list's column, a record page's fields): its path, by which the kit shows it by its type,
 * or its path and what the app shows of the record instead.
 */
type FieldView<E extends AnyEntity> =
  | FieldPath<E['fields']>
  | { readonly field: FieldPath<E['fields']>; readonly render: (record: RecordOf<E>) => ReactNode };

/** A `FieldView` of any entity. */
type FieldViewSpec = string | {
  readonly field: string;
  render(record: BaseRecord & Readonly<Record<string, unknown>>): ReactNode;
};

/** A form's field: its name, or its name and the app's own field, which takes its binding (`bind`). */
type FormItem<E extends AnyEntity> =
  | Editable<E>
  | {
    [K in Editable<E>]: {
      readonly field: K;
      readonly render: (bind: FormBindings<E['fields']>[K & keyof FormBindings<E['fields']>]) => ReactNode;
    };
  }[Editable<E>];

/** A form's fields in their order; an array of several is one row. */
type FormLayout<E extends AnyEntity> = readonly (FormItem<E> | readonly FormItem<E>[])[];

/**
 * A list: its columns alone, or its columns, the ones hidden at the start (all the columns name them too) and its sort,
 * each optional. Without columns: every field, the title first, long texts hidden.
 */
type ListView<E extends AnyEntity> = readonly FieldView<E>[] | {
  readonly columns?: readonly FieldView<E>[];
  readonly hidden?: readonly FieldPath<E['fields']>[];
  readonly sort?: FieldPath<E['fields']> | { readonly [P in FieldPath<E['fields']>]?: SortDirection };
};

/** A list of any entity as the kit reads it; what is not there is the kit's choice. */
type ListSpec = {
  readonly columns?: readonly FieldViewSpec[];
  readonly hidden?: readonly string[];
  readonly sort?: { readonly field: string; readonly direction: SortDirection };
};

/** The props of what shows a record: a record page of the app's own, its overview, a tab. */
type RecordTabProps<E extends AnyEntity> = { readonly record: RecordOf<E> };

/**
 * A record page's tab: the records of an entity that point to this one (the entity, or `related()` with its columns), a
 * list of another entity by a query (`listOf()`), or a component of the app's.
 */
type RecordTab<E extends AnyEntity> = AnyEntity | RelatedTabSpec | ListTabSpec | ComponentType<RecordTabProps<E>>;

/** A record page's tab of the records of an entity (or a link) that point to this record. */
type RelatedTabSpec = {
  readonly kind: 'related';
  readonly entity: AnyEntity;
  readonly list: ListSpec;
};

/** A record page's tab that lists the records of another entity a query of the record finds. */
type ListTabSpec = {
  readonly kind: 'list';
  readonly entity: AnyEntity;
  readonly list: ListSpec;
  where(record: BaseRecord): Readonly<Record<string, unknown>>;
};

/**
 * A module's record page: its overview's fields alone, or the fields below its title that have a value, its overview
 * (its fields, all without it, or a component of the app's), the actions in its header, and its tabs in their order, by
 * their key, which is their path. Without `tabs`: one per relation that points to the entity.
 */
type PageView<E extends AnyEntity> = readonly FieldView<E>[] | {
  readonly subtitle?: readonly FieldView<E>[];
  readonly fields?: readonly FieldView<E>[] | ComponentType<RecordTabProps<E>>;
  readonly actions?: readonly ActionSpec<E>[];
  readonly tabs?: Readonly<Record<string, RecordTab<E>>>;
};

/**
 * How a module shows an entity: its list, its form, its record page. Each is left out (the kit's choice), described, or
 * a component of the app's in its place, around which everything else stays the kit's.
 */
type EntityModuleView<E extends AnyEntity> = {
  readonly icon?: AppIcon;
  /** A component: the module's page. */
  readonly list?: ListView<E> | ComponentType;
  /** Without it: every field that is edited. A component: the content of the form's dialog. */
  readonly form?: FormLayout<E> | ComponentType<FormContentProps<E['fields']>>;
  /** A component: the whole page of a record, which the kit has loaded. */
  readonly page?: PageView<E> | ComponentType<RecordTabProps<E>>;
};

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
    readonly fields?: readonly FieldViewSpec[] | RecordComponent;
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
