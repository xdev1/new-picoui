import type {
  ActionSpec,
  AnyEntity,
  FieldPath,
  RecordOf,
  SortDirection,
  ValueOf,
  ValuesOf,
  WhereOf,
} from 'domain-spec';

import type { DialogWidth, IconContent } from 'picoui';

import type { FormBindings } from '../form/typed-form.js';
import type { LayoutOf } from './views.js';

export type {
  EntityListIn,
  EntityModuleViewOf,
  EntityRecordIn,
  FieldViewIn,
  FormLayoutIn,
  ListActionOf,
  ListViewIn,
  NumberField,
  PageViewOf,
  RecordLayoutIn,
  RecordTabProps,
  RelatedListViewIn,
  TabListViewIn,
};

// How an app describes the views of an entity `E`, typed by its fields: `C` is what is rendered
// (`react/api/` fills it in). What the kit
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

/**
 * A form's fields in their order; an array of several is one row, `{ section, fields }` fields under
 * a heading, an array of sections several side by side, `{ tab, fields }` all of these in a tab.
 * The headings and the tabs' labels are the app's texts of those keys.
 */
type FormLayoutIn<E extends AnyEntity, C> = LayoutOf<FormItemIn<E, C>>;

/** The fields a record shows, in rows, sections and tabs like a form's. */
type RecordLayoutIn<E extends AnyEntity, C> = LayoutOf<FieldViewIn<E, C>>;

/**
 * A list: its columns alone, or its columns, the ones hidden at the start (all the columns name
 * them too), its sort and its filters, each optional. Without columns: every field, the title
 * first, long texts hidden.
 */
type ListViewIn<E extends AnyEntity, C> = readonly FieldViewIn<E, C>[] | ListDetails<E, C>;

type ListDetails<E extends AnyEntity, C> = {
  readonly columns?: readonly FieldViewIn<E, C>[];
  readonly hidden?: readonly FieldPath<E['fields']>[];
  readonly sort?: FieldPath<E['fields']> | { readonly [P in FieldPath<E['fields']>]?: SortDirection };
  /**
   * The fields with a filter, in their order, columns or not; each filter by its field's type. Also
   * the entity's own filters, by their names: a relation, a choice or a boolean, of one value.
   * Without it, every column has one whose type allows it; `[]`: none. Records with an order of
   * their own have none.
   */
  readonly filters?: readonly (FieldPath<E['fields']> | (keyof E['filters'] & string))[];
  /**
   * What an expanded row shows: the fields that have a value; without any, the row does not expand.
   */
  readonly detail?: readonly FieldViewIn<E, C>[];
};

/**
 * An action on a list's records: itself, or with how it shows: with an `icon` (a CSS image, or a
 * framework's) it is a button of each row too, not only of the toolbar; `width` and `maximizable`
 * are its form's dialog's.
 */
type ListActionOf<E extends AnyEntity> = ActionSpec<E> | {
  readonly action: ActionSpec<E>;
  readonly icon?: IconContent;
  readonly width?: DialogWidth;
  readonly maximizable?: boolean;
};

type TabDetails<E extends AnyEntity, C> = ListDetails<E, C> & { readonly actions?: readonly ListActionOf<E>[] };

/** A list in a record page's tab: like a module's, with actions. */
type TabListViewIn<E extends AnyEntity, C> = readonly FieldViewIn<E, C>[] | TabDetails<E, C>;

/** The fields whose values are numbers, by name. */
type NumberField<E extends AnyEntity> = {
  [P in keyof E['fields'] & string]: NonNullable<ValueOf<E['fields'][P]>> extends number ? P : never;
}[keyof E['fields'] & string];

/**
 * A tab's list of the records that point to the page's. Where they have an order of their own (the
 * entity's `order`), they are dragged to their places, and the list may be in groups.
 */
type RelatedListViewIn<E extends AnyEntity, C> = readonly FieldViewIn<E, C>[] | RelatedDetails<E, C>;

type RelatedDetails<E extends AnyEntity, C> = TabDetails<E, C> & {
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
 * An entity's list as a part of the app's own view: the entity, and what of it is not the kit's
 * choice. Without columns, the list is as the entity's module describes it. With `where` naming the
 * parent of records that have an order of their own, they are dragged to their places.
 */
type EntityListIn<E extends AnyEntity, C> = RelatedDetails<E, C> & {
  readonly entity: E;
  /** Conditions of its own, besides the user's filters. */
  readonly where?: WhereOf<E>;
  /** The values a new record gets and its form does not ask for. */
  readonly fixed?: Partial<ValuesOf<E['fields']>>;
  /** In place of the record's page: where "Open" leads. */
  readonly open?: (record: RecordOf<E>) => void;
  /** The heading, after which the number of rows shows. */
  readonly title?: string;
  /** A line below the heading. */
  readonly subtitle?: string;
  /** The list's name for its saved filters; without it, none are saved. */
  readonly name?: string;
};

/**
 * A record as a part of the app's own view, shown and edited there: the entity, the record's id, and
 * its fields in their order, laid out like a form's. A field's `render` is what it shows of the record; it is edited by its
 * type. Without `fields`, the record is as its module describes it: its page's fields, and its form.
 */
type EntityRecordIn<E extends AnyEntity, C> = {
  readonly entity: E;
  readonly id: string;
  readonly fields?: RecordLayoutIn<E, C>;
};

/**
 * What a component gets that shows a record: a record page of the app's own, its overview, a tab.
 */
type RecordTabProps<E extends AnyEntity> = { readonly record: RecordOf<E> };

/**
 * A module's record page: its overview's fields alone, or the fields below its title that have a
 * value, its overview (its fields, all without it, or a component of the app's), the actions in its
 * header, and its tabs in their order, by their key, which is their path. Without `tabs`: one per
 * relation that points to the entity. `Part` is a component that gets a record.
 */
type PageViewOf<E extends AnyEntity, C, Part, Tab> = RecordLayoutIn<E, C> | {
  readonly subtitle?: readonly FieldViewIn<E, C>[];
  readonly fields?: RecordLayoutIn<E, C> | Part;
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
  /** The page of a new record, a component (`meetings`: `#/meetings/new`); without it, there is none. */
  readonly create?: List;
};
