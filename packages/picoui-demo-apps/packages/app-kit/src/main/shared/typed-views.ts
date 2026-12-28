import type { DialogWidth } from 'picoui';

import type { ActionSpec, AnyEntity, RecordOf, SortDirection } from '../api/entity.js';
import type { FieldPath, ValueOf } from '../api/fields.js';
import type { FormBindings } from '../form/typed-form.js';

export type {
  EntityModuleViewOf,
  FieldViewIn,
  FormLayoutIn,
  ListActionOf,
  ListViewIn,
  PageViewOf,
  RecordTabProps,
  RelatedListViewIn,
  TabListViewIn,
};

// How an app describes the views of an entity `E`, typed by its fields, for any stack: `C` is what
// the stack renders. Each stack's entry gives them its own content and components. What the kit
// reads of them, untyped, is in `views.ts`.

type Editable<E extends AnyEntity> = {
  [K in keyof E['fields'] & string]: E['fields'][K] extends { readonly computed: false } ? K : never;
}[keyof E['fields'] & string];

/**
 * A field where it is shown (a list's column, a record page's fields): its path, by which the kit
 * shows it by its type, or its path and what the app shows of the record instead.
 */
type FieldViewIn<E extends AnyEntity, C> =
  | FieldPath<E['fields']>
  | { readonly field: FieldPath<E['fields']>; readonly render: (record: RecordOf<E>) => C };

/**
 * A form's field: its name, or its name and the app's own field, which takes its binding (`bind`).
 */
type FormItemIn<E extends AnyEntity, C> =
  | Editable<E>
  | {
    [K in Editable<E>]: {
      readonly field: K;
      readonly render: (bind: FormBindings<E['fields']>[K & keyof FormBindings<E['fields']>]) => C;
    };
  }[Editable<E>];

/** A form's fields in their order; an array of several is one row. */
type FormLayoutIn<E extends AnyEntity, C> = readonly (FormItemIn<E, C> | readonly FormItemIn<E, C>[])[];

/**
 * A list: its columns alone, or its columns, the ones hidden at the start (all the columns name
 * them too) and its sort, each optional. Without columns: every field, the title first, long texts
 * hidden.
 */
type ListViewIn<E extends AnyEntity, C> = readonly FieldViewIn<E, C>[] | ListDetails<E, C>;

type ListDetails<E extends AnyEntity, C> = {
  readonly columns?: readonly FieldViewIn<E, C>[];
  readonly hidden?: readonly FieldPath<E['fields']>[];
  readonly sort?: FieldPath<E['fields']> | { readonly [P in FieldPath<E['fields']>]?: SortDirection };
  /**
   * What an expanded row shows: the fields that have a value; without any, the row does not expand.
   */
  readonly detail?: readonly FieldViewIn<E, C>[];
};

/**
 * An action on a list's records: itself, or with how it shows: with an `icon` (a CSS image) it is a
 * button of each row too, not only of the toolbar; `width` and `maximizable` are its form's
 * dialog's.
 */
type ListActionOf<E extends AnyEntity> = ActionSpec<E> | {
  readonly action: ActionSpec<E>;
  readonly icon?: string;
  readonly width?: DialogWidth;
  readonly maximizable?: boolean;
};

type TabDetails<E extends AnyEntity, C> = ListDetails<E, C> & { readonly actions?: readonly ListActionOf<E>[] };

/** A list in a record page's tab: like a module's, with actions. */
type TabListViewIn<E extends AnyEntity, C> = readonly FieldViewIn<E, C>[] | TabDetails<E, C>;

// The fields whose values are numbers, by name.
type NumberField<E extends AnyEntity> = {
  [P in keyof E['fields'] & string]: NonNullable<ValueOf<E['fields'][P]>> extends number ? P : never;
}[keyof E['fields'] & string];

/**
 * A tab's list of the records that point to the page's. Where they have an order of their own (the
 * entity's `order`), they are dragged to their places, and the list may be in groups.
 */
type RelatedListViewIn<E extends AnyEntity, C> =
  | readonly FieldViewIn<E, C>[]
  | TabDetails<E, C> & {
    /**
     * The relation whose records are the groups, in their order, the empty ones too; they have an
     * `order` within the same record. A button opens a list of them, to add, rename, delete and
     * drag them.
     */
    readonly group?: keyof E['fields'] & string;
    /** Numbers by the records' places: `2`, in a group `2.1`. */
    readonly numbered?: boolean;
    /** The number whose sum each group's header shows. */
    readonly sum?: NumberField<E>;
  };

/**
 * What a component gets that shows a record: a record page of the app's own, its overview, a tab.
 */
type RecordTabProps<E extends AnyEntity> = { readonly record: RecordOf<E> };

/**
 * A module's record page: its overview's fields alone, or the fields below its title that have a
 * value, its overview (its fields, all without it, or a component of the app's), the actions in its
 * header, and its tabs in their order, by their key, which is their path. Without `tabs`: one per
 * relation that points to the entity. `Part` is a stack's component that gets a record.
 */
type PageViewOf<E extends AnyEntity, C, Part, Tab> = readonly FieldViewIn<E, C>[] | {
  readonly subtitle?: readonly FieldViewIn<E, C>[];
  readonly fields?: readonly FieldViewIn<E, C>[] | Part;
  readonly actions?: readonly ActionSpec<E>[];
  readonly tabs?: Readonly<Record<string, Tab>>;
};

/**
 * How a module shows an entity: its list, its form, its record page. Each is left out (the kit's
 * choice), described, or a component of the app's in its place, around which everything else stays
 * the kit's.
 */
type EntityModuleViewOf<E extends AnyEntity, C, Icon, List, Form, Page> = {
  readonly icon?: Icon;
  /** A component: the module's page. */
  readonly list?: ListViewIn<E, C> | List;
  /** Without it: every field that is edited. A component: the content of the form's dialog. */
  readonly form?: FormLayoutIn<E, C> | Form;
  /** A component: the whole page of a record, which the kit has loaded. */
  readonly page?: Page;
};
