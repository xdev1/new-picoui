import type { ComponentType } from 'react';

import type { ActionSpec, AnyAction, AnyEntity, BaseRecord, RecordOf, SortDirection } from './entity.js';
import type { FieldPath } from './fields.js';

export type {
  AnyModule,
  AppSpec,
  AppTexts,
  EntityModuleSpec,
  EntityModuleView,
  FormLayout,
  ListTabSpec,
  ListView,
  PageModuleSpec,
  PageView,
  RecordTab,
  RecordTabProps,
};

type Editable<E extends AnyEntity> = {
  [K in keyof E['fields'] & string]: E['fields'][K] extends { readonly computed: false } ? K : never;
}[keyof E['fields'] & string];

/** A form's fields in their order; an array of several is one row. */
type FormLayout<E extends AnyEntity> = readonly (Editable<E> | readonly Editable<E>[])[];

/** A module's list: its columns (field paths), the ones hidden at the start, its sort. */
type ListView<E extends AnyEntity> = {
  readonly columns: readonly FieldPath<E['fields']>[];
  readonly hidden?: readonly FieldPath<E['fields']>[];
  readonly sort?: FieldPath<E['fields']> | { readonly [P in FieldPath<E['fields']>]?: SortDirection };
};

/** The props of a record page's tab of the app's own. */
type RecordTabProps<E extends AnyEntity> = { readonly record: RecordOf<E> };

/** A record page's tab: a component of the app's, or a list of another entity (`listOf()`). */
type RecordTab<E extends AnyEntity> = ComponentType<RecordTabProps<E>> | ListTabSpec;

/** A record page's tab that lists the records of another entity a query of the record finds. */
type ListTabSpec = {
  readonly kind: 'list';
  readonly entity: AnyEntity;
  where(record: BaseRecord): Readonly<Record<string, unknown>>;
};

/** A module's record page: its fields (all without it), the actions in its header, its own tabs. */
type PageView<E extends AnyEntity> = {
  readonly fields?: readonly FieldPath<E['fields']>[];
  readonly actions?: readonly ActionSpec<E>[];
  readonly tabs?: Readonly<Record<string, RecordTab<E>>>;
};

/** How a module shows an entity: its list, its form, its record page. */
type EntityModuleView<E extends AnyEntity> = {
  readonly list: ListView<E>;
  /** Without it: every field that is not computed. */
  readonly form?: FormLayout<E>;
  readonly page?: PageView<E>;
};

/** An entity's module (`entityModule()`): its list and its record pages. */
type EntityModuleSpec = {
  readonly kind: 'entity';
  readonly entity: AnyEntity;
  readonly list: {
    readonly columns: readonly string[];
    readonly hidden: readonly string[];
    readonly sort?: { readonly field: string; readonly direction: SortDirection };
  };
  readonly form: readonly (string | readonly string[])[];
  readonly page: {
    readonly fields?: readonly string[];
    readonly actions: readonly AnyAction[];
    readonly tabs: Readonly<Record<string, ComponentType<{ readonly record: never }> | ListTabSpec>>;
  };
};

/** A page of the app's own (`page()`). */
type PageModuleSpec = { readonly kind: 'page'; readonly component: ComponentType };

type AnyModule = EntityModuleSpec | PageModuleSpec;

/**
 * The app's English texts, the master of its translations: by flat camelCase keys. Labels have keys of their own
 * parts: `organization` and `organizationPlural` (an entity), `organizationName` (a field), `organizationAddressCity`
 * (a group's field), `meetingStatusPlanned` (a choice's value), `meetingCancel` (an action), `home` (a page). Without
 * one, the name made readable.
 */
type AppTexts = Readonly<Record<string, string>>;

/** The app (`defineApp()`): its start page, its modules by their path, its texts. */
type AppSpec = {
  readonly kind: 'app';
  readonly title: string;
  readonly home?: PageModuleSpec;
  readonly modules: Readonly<Record<string, AnyModule>>;
  readonly texts: AppTexts;
};
