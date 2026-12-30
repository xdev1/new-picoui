import type { ActionSpec, AnyEntity, FieldPath, RecordOf, SortDirection, WhereOf } from 'domain-spec';
import type { ComponentType, ReactElement, ReactNode } from 'react';

import type { FieldBindingOf } from '../../form/typed-form.js';

export type {
  EntityFieldProps,
  EntityFields,
  EntityFormProps,
  EntityTableProps,
  FormTabMode,
  FormTabProps,
  FormTabsProps,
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

type EntityTableProps<E extends AnyEntity> = {
  entity: E;
  /** The columns in their order, by the fields' paths, each with its heading. */
  columns: { readonly [P in FieldPath<E['fields']>]?: TableColumnView<E> };
  sort?: FieldPath<E['fields']> | { readonly [P in FieldPath<E['fields']>]?: SortDirection };
  /** Conditions of its own, besides the user's filters. */
  where?: WhereOf<E>;
  /** The heading, after which the number of rows shows. */
  title?: string;
  /** A line below the heading. */
  subtitle?: string;
  /** The name for its saved filters; without it, none are saved. */
  name?: string;
  /** A double click on a row, and its button "Open". */
  onOpen?: (record: RecordOf<E>) => void;
  /** With it there is "New". */
  onNew?: () => void;
  /** Rows can be selected, and "Delete" removes them after a question; those the user may not remove stay. */
  removable?: boolean;
};
