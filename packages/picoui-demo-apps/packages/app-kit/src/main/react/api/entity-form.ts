import type { ActionSpec, AnyEntity, FieldPath, RecordOf, SortDirection, ValuesOf, WhereOf } from 'domain-spec';
import type { ComponentType, ReactElement, ReactNode } from 'react';

import type { IconContent } from 'picoui';

import type { FieldBindingOf } from '../../form/typed-form.js';
import type { NumberField } from '../../shared/typed-views.js';

export type {
  EntityFieldProps,
  EntityFields,
  EntityFormProps,
  EntityTableProps,
  FormTabMode,
  FormTabProps,
  FormTabsProps,
  TableButton,
  TableColumnView,
};

/** A field in the content of an `EntityForm`: `B` is its binding while it is edited. */
type EntityFieldProps<B> = {
  /** Its label, the text itself. */
  label: string;
  /** The app's own field in place of the fitting one, while it is edited: `(bind) => <Slider bind={bind} />`. */
  render?: (bind: B) => ReactNode;
};

/** A component per field of an entity, a group's under its name: `field.title`, `field.address.city`. */
type EntityFields<F> = {
  readonly [K in keyof F]: F[K] extends { readonly kind: 'group'; readonly fields: infer G } ? EntityFields<G>
    : ComponentType<EntityFieldProps<FieldBindingOf<F[K]>>>;
};

type EntityFormProps<E extends AnyEntity> = {
  entity: E;
  /** The record; without it, a new one is created. */
  id?: string | undefined;
  /** `view`: only shown, without "Edit". */
  mode?: 'view';
  /** The values a new record gets and does not ask for: `{ meeting: record.id }`. */
  fixed?: Partial<ValuesOf<E['fields']>> | undefined;
  /** The heading, and the record's name in the question before it is deleted; without a record while one is created. */
  title: (record: RecordOf<E> | undefined) => string;
  /** With it there is "Delete"; `onDone`: where to go then. `question`: in place of the kit's. */
  remove?: { readonly question?: (record: RecordOf<E>) => string; readonly onDone: () => void };
  /** The entity's actions, as buttons while the record shows; one that is not possible for it is not there. */
  actions?: readonly ActionSpec<E>[];
  /** A new record was created: where to go then. Without it, the next new one. */
  onCreated?: (record: RecordOf<E>) => void;
  /** A new record was given up. */
  onCancel?: () => void;
  /** The content: the fields, and whatever the app wants between them. */
  children: (field: EntityFields<E['fields']>) => ReactNode;
};

type FormTabMode = 'create' | 'view' | 'edit';

type FormTabProps = {
  label: string;
  /**
   * Its part of the path on the record's own page (`agenda`: `#/meetings/m1/agenda`), so a link leads to it and Back
   * goes to the tab before. Without it, the path does not say that it is open.
   */
  name?: string;
  /** When the tab is there; without it, always. */
  modes?: readonly FormTabMode[];
  children?: ReactNode;
};

type FormTabsProps = {
  /** `FormTab`s, themselves the children. */
  children: ReactElement<FormTabProps> | readonly (ReactElement<FormTabProps> | false | null | undefined)[];
};

/** A column: its heading, or its heading with more of it. */
type TableColumnView<E extends AnyEntity> = string | {
  readonly label: string;
  /** What its cells show, in place of the field's value. */
  readonly render?: (record: RecordOf<E>) => ReactNode;
  /** Not shown at first: the user shows it. */
  readonly hidden?: boolean;
};

/** A button of the app's own. */
type TableButton<A extends readonly unknown[] = []> = {
  readonly label: string;
  readonly icon?: IconContent;
  readonly onClick: (...args: A) => void;
};

type EntityTableProps<E extends AnyEntity> = {
  entity: E;
  /** The columns in their order, by the fields' paths, each with its heading. */
  columns: { readonly [P in FieldPath<E['fields']>]?: TableColumnView<E> };
  sort?: FieldPath<E['fields']> | { readonly [P in FieldPath<E['fields']>]?: SortDirection };
  /** Conditions of its own, besides the user's filters. */
  where?: WhereOf<E>;
  /**
   * For records with an order of their own, with `where` naming their parent (they are dragged to their places then):
   * their numbers in a first column, in a group `2.1`.
   */
  numbered?: boolean;
  /**
   * Likewise: groups by a relation (`by`), whose records have an order within the same parent, the empty ones too. `sum`:
   * the number whose sum each group's header shows.
   */
  group?: { readonly by: keyof E['fields'] & string; readonly sum?: NumberField<E> };
  /** What an expanded row shows of its record; a row for which there is nothing (`false`, `null`) does not expand. */
  detail?: (record: RecordOf<E>) => ReactNode;
  /** The heading, after which the number of rows shows. */
  title?: string;
  /** A line below the heading. */
  subtitle?: string;
  /** The name for its saved filters; without it, none are saved. */
  name?: string;
  /** A double click on a row, and its button "Open" ("Download" for a file entity). */
  onOpen?: (record: RecordOf<E>) => void;
  /** With it a row has "Edit", where the user may edit it. */
  onEdit?: (record: RecordOf<E>) => void;
  /** With it there is "New" ("Add" for a link, "Upload" for a file entity). */
  onNew?: () => void;
  /** Rows can be selected, and "Delete" removes them after a question; those the user may not remove stay. */
  removable?: boolean;
  /** Buttons of the app's own above the rows. */
  actions?: readonly TableButton[];
  /**
   * Buttons of the app's own in each row, with an icon only that. A double click runs `onOpen`, without it the first of
   * these, without any `onEdit`.
   */
  rowActions?: readonly TableButton<[record: RecordOf<E>]>[];
};
