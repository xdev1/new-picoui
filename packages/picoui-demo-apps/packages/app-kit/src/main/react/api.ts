import type { Action, FileValue, InitialValues, WriteResult } from 'domain-spec';
import type {
  AnyEntity,
  DomainEntity,
  Fields,
  FieldValue,
  InnerOf,
  PathOf,
  RelationOf,
  SortOf,
  TargetOf,
  ValueAtPath,
  ViewRecordOf,
  ViewWhereOf,
} from 'domain-spec/reading';
import type { ComponentType, ReactElement, ReactNode } from 'react';

import type { BadgeTone, IconContent, SavedFilters } from 'picoui';
import type { FieldBinding } from 'picoui/react';

export type {
  ActionFormProps,
  EntityFields,
  EntityFormProps,
  EntityTableProps,
  FormMode,
  FormTabProps,
  FormTabsProps,
  IncludeOf,
  LabelsOf,
  ListCardProps,
  ListQuery,
  ParamFields,
  TableButton,
  TableColumnOf,
  TonesOf,
  UploadFormProps,
};

type Simple<V> = Exclude<V, undefined>;

type OneOf<V> = V extends readonly (infer X)[] ? X : V;

// Of a choice only, whose values are literals: neither any text nor a branded one.
type LiteralIn<V> = V extends string
  ? (string extends V ? never : V extends { readonly [x: symbol]: unknown } ? never : V)
  : never;

type ChoiceIn<V> = LiteralIn<OneOf<Simple<V>>>;

/** What the values of a choice, or the states, are called. */
type LabelsOf<C extends string> = Readonly<Record<C, string>> | ((value: C) => string);

/** The badges they have; without them, a text. */
type TonesOf<C extends string> = { readonly [K in C]?: BadgeTone };

/** The value as its field of picoui has it: a date is a text there. */
type BoundOf<V> = V extends readonly unknown[] ? readonly string[]
  : V extends boolean ? boolean
  : V extends number ? number | null
  : string;

type CommonProps<R> = {
  /** Its label, the text itself. */
  label: string;
  /** A help below the label, while it is edited. */
  description?: string | undefined;
  /** The app's own look of its value, while it is not edited. */
  renderValue?: (record: R) => ReactNode;
};

type OwnInput<V> = {
  /** The app's own field in place of the fitting one, while it is edited: `(bind) => <Slider bind={bind} />`. */
  render?: (bind: FieldBinding<BoundOf<Simple<V>>>) => ReactNode;
};

type ValueProps<V, R> =
  & CommonProps<R>
  & OwnInput<V>
  & ([ChoiceIn<V>] extends [never] ? (Simple<V> extends string ? { rows?: number } : unknown)
    : { labels: LabelsOf<ChoiceIn<V>>; tones?: TonesOf<ChoiceIn<V>> });

type ShownName<E extends AnyEntity> = keyof E['fields'] & string;

type RelationProps<T extends AnyEntity, V, R> = CommonProps<R> & OwnInput<V> & {
  /** The field of the other record that is seen, also in the choice; saved is its id. */
  show: ShownName<T>;
};

type StateNames<V> = Simple<V> extends infer S ? (S extends { readonly is: infer I extends string } ? I : never)
  : never;

type StateParts<V, R> = {
  readonly [I in StateNames<V>]: {
    readonly [K in Exclude<keyof Extract<Simple<V>, { readonly is: I }>, 'is'>]-?: ComponentType<
      ValueProps<Extract<Simple<V>, { readonly is: I }>[K], R>
    >;
  };
};

type FileParts<R> = { readonly [K in Exclude<keyof FileValue, 'id'>]: ComponentType<ValueProps<FileValue[K], R>> };

// By its value: a group has fields within it, a state its name, a file its id. None for a list.
type ComponentOf<F extends Fields[string], R> = [InnerOf<F>] extends [never]
  ? ComponentType<ValueProps<FieldValue<F>, R>>
  : Simple<FieldValue<F>> extends readonly unknown[] ? never
  : Simple<FieldValue<F>> extends { readonly is: string } ?
      & ComponentType<
        CommonProps<R> & { labels: LabelsOf<StateNames<FieldValue<F>>>; tones?: TonesOf<StateNames<FieldValue<F>>> }
      >
      & StateParts<FieldValue<F>, R>
  : Simple<FieldValue<F>> extends { readonly uploadedAt: unknown; readonly size: unknown }
    ? ComponentType<CommonProps<R>> & FileParts<R>
  : { readonly [K in keyof InnerOf<F>]: ComponentType<ValueProps<FieldValue<InnerOf<F>[K]>, R>> };

/** A component per field of an entity: `field.title`, one of a group `field.address.city`. */
type EntityFields<E extends DomainEntity> = {
  readonly [K in keyof E['fields'] & string]: K extends RelationOf<E>
    ? ComponentType<RelationProps<TargetOf<E, K>, FieldValue<E['fields'][K]>, ViewRecordOf<E>>>
    : ComponentOf<E['fields'][K], ViewRecordOf<E>>;
};

/** A component per parameter of an action. */
type ParamFields<P extends Fields> = { readonly [K in keyof P & string]: ComponentOf<P[K], never> };

/** Per relation, the fields that are needed of the other record. */
type IncludeOf<E extends DomainEntity> = { readonly [K in RelationOf<E>]?: readonly ShownName<TargetOf<E, K>>[] };

type EntityFormProps<E extends DomainEntity> = {
  entity: E;
  /** The record; without it, a new one is created. */
  id?: string | undefined;
  /** `view`: only shown, without "Edit". */
  mode?: 'view';
  /** What `title`, `actions` and `renderValue` read of related records; the fields' own (`show`) is there. */
  include?: IncludeOf<E>;
  /** The values a new record gets and does not ask for: `{ meeting: id }`. */
  fixed?: Partial<InitialValues<E['fields']>> | undefined;
  /** The heading, and the record's name in the question before it is deleted; without a record while one is created. */
  title: (record: ViewRecordOf<E> | undefined) => string;
  /** With it there is "Delete"; `onDone`: where to go then. `question`: in place of the kit's. */
  remove?: { readonly question?: (record: ViewRecordOf<E>) => string; readonly onDone: () => void };
  /** The app's own buttons while the record shows: `(meeting) => meeting.can.cancel && <Button …>`. */
  actions?: (record: ViewRecordOf<E>) => ReactNode;
  /** A new record was created: where to go then. Without it, the next new one. */
  onCreated?: (record: ViewRecordOf<E>) => void;
  /** A new record was given up. */
  onCancel?: () => void;
  /** The content: the fields, and whatever the app wants between them. */
  children: (field: EntityFields<E>) => ReactNode;
};

type ActionFormProps<E extends AnyEntity, X extends string, P extends Fields> = {
  action: Action<E, X, P>;
  /** The record it is for. */
  id: string;
  /** The parameters' start values, in place of their defaults. */
  start?: Partial<InitialValues<P>>;
  children: (field: ParamFields<P>) => ReactNode;
};

type ListCardProps<E extends DomainEntity> = Omit<ListQuery<E>, 'search' | 'page'> & {
  entity: E;
  heading: string;
  /** A line below the heading. */
  help?: string;
  /** What it says without records, in place of the kit's text. */
  empty?: string;
  /** The most records shown (5 by default); of the others only the number. */
  limit?: number;
  /** Before the title. */
  start?: (record: ViewRecordOf<E>) => ReactNode;
  /** Usually a link to the record's page. */
  title: (record: ViewRecordOf<E>) => ReactNode;
  /** Below the title. */
  subtitle?: (record: ViewRecordOf<E>) => ReactNode;
  /** At the entry's end. */
  end?: (record: ViewRecordOf<E>) => ReactNode;
};

type UploadFormProps = {
  /** What the files are, for assistive tech. */
  label: string;
  /** Makes the record of a file. One that is refused ends the saving, with its reason in the dialog. */
  save: (file: FileValue) => Promise<WriteResult<unknown>>;
};

type FormMode = 'create' | 'view' | 'edit';

type FormTabProps = {
  label: string;
  /**
   * Its part of the path on the record's own page (`agenda`: `#/meetings/m1/agenda`), so a link leads to it and Back
   * goes to the tab before. Without it, the path does not say that it is open.
   */
  name?: string;
  /** When the tab is there; without it, always. */
  modes?: readonly FormMode[];
  children?: ReactNode;
};

type FormTabsProps = {
  /** `FormTab`s, themselves the children. */
  children: ReactElement<FormTabProps> | readonly (ReactElement<FormTabProps> | false | null | undefined)[];
};

/** Which records of an entity, in which order. */
type ListQuery<E extends DomainEntity> = {
  readonly where?: ViewWhereOf<E>;
  readonly search?: string;
  readonly sort?: SortOf<E>;
  readonly page?: { readonly offset: number; readonly limit: number };
  readonly include?: IncludeOf<E>;
};

type Cell =
  | string
  | number
  | boolean
  | Temporal.PlainDate
  | Temporal.PlainDateTime
  | Temporal.ZonedDateTime
  | Temporal.PlainTime
  | Temporal.Instant
  | readonly string[];

/** The paths with a value of their own: no whole group, no list, and of a relation a field of its record. */
type ColumnPath<E extends DomainEntity> = {
  [P in PathOf<E>]: P extends RelationOf<E> | 'id' | `${string}.id` ? never
    : Simple<ValueAtPath<E, P>> extends Cell ? P
    : never;
}[PathOf<E>];

type ColumnMore<E extends DomainEntity> = {
  readonly label: string;
  /** What its cells show, in place of the field's value. */
  readonly render?: (record: ViewRecordOf<E>) => ReactNode;
  /** What else `render` reads of related records. */
  readonly include?: IncludeOf<E>;
  /** Not shown at first: the user shows it. */
  readonly hidden?: boolean;
};

/** A column: its heading, or its heading with more of it. A choice needs the names of its values. */
type TableColumnOf<E extends DomainEntity, P extends PathOf<E>> = [ChoiceIn<ValueAtPath<E, P>>] extends [never]
  ? string | ColumnMore<E>
  : ColumnMore<E> & {
    readonly labels: LabelsOf<ChoiceIn<ValueAtPath<E, P>>>;
    readonly tones?: TonesOf<ChoiceIn<ValueAtPath<E, P>>>;
  };

/** A button of the app's own. */
type TableButton<A extends readonly unknown[] = []> = {
  readonly label: string;
  readonly icon?: IconContent;
  readonly onClick: (...args: A) => void;
};

// The records of a relation, in whose order the groups are.
type GroupOf<E extends DomainEntity> = {
  [K in RelationOf<E>]: {
    readonly by: K;
    /** The field that is the group's heading. */
    readonly show: ShownName<TargetOf<E, K>>;
    /** The number whose sum the heading has too. */
    readonly sum?: NumberName<E>;
  };
}[RelationOf<E>];

type NumberName<E extends AnyEntity> = {
  [K in ShownName<E>]: Simple<FieldValue<E['fields'][K]>> extends number ? K : never;
}[ShownName<E>];

type EntityTableProps<E extends DomainEntity> = {
  entity: E;
  /** The columns in their order, by the fields' paths, each with its heading. */
  columns: { readonly [P in ColumnPath<E>]?: TableColumnOf<E, P> };
  /** What the functions below read of related records; the columns' own is there. */
  include?: IncludeOf<E>;
  sort?: SortOf<E>;
  /** Conditions of its own, besides the user's filters. */
  where?: ViewWhereOf<E>;
  /**
   * For records with an order of their own, with `where` naming their parent (they are dragged to their places then):
   * their numbers in a first column, in a group `2.1`.
   */
  numbered?: boolean;
  /** Likewise: groups by a relation whose records have an order within the same parent, the empty ones too. */
  group?: GroupOf<E>;
  /** What an expanded row shows of its record; a row for which there is nothing (`false`, `null`) does not expand. */
  detail?: (record: ViewRecordOf<E>) => ReactNode;
  /** The heading, after which the number of rows shows. */
  title?: string;
  /** A line below the heading. */
  subtitle?: string;
  /** A double click on a row, and its button "Open". */
  onOpen?: (record: ViewRecordOf<E>) => void;
  /** With it a row has "Edit", where the user may change it. */
  onEdit?: (record: ViewRecordOf<E>) => void;
  /** With it there is "New" ("Add" for a link), where the user may create one. */
  onNew?: () => void;
  /**
   * Rows can be selected, and "Delete" removes them after a question; those the user may not remove stay. `question`: in
   * place of the kit's, for the records that go (at least one), e.g. what goes with them.
   */
  removable?: boolean | { readonly question: (records: readonly ViewRecordOf<E>[]) => string };
  /** With it the user names filters and sets them again: `useSavedFilters()`, or the app's own from a server. */
  savedFilters?: SavedFilters;
  /** Buttons of the app's own above the rows. */
  actions?: readonly TableButton[];
  /**
   * Buttons of the app's own in each row, with an icon only that. A double click runs `onOpen`, without it the first of
   * these, without any `onEdit`.
   */
  rowActions?: readonly TableButton<[record: ViewRecordOf<E>]>[];
};
