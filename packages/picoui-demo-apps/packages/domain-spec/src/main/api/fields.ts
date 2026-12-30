import type { AnyEntity } from './entity.js';

export type {
  AnyFieldSpec,
  BelongsToOptions,
  ChoiceOptions,
  ChoiceTone,
  DateTimeOptions,
  FieldCheck,
  FieldKind,
  FieldMap,
  FieldOptions,
  FieldPath,
  FieldPresence,
  FieldSpec,
  FileRef,
  FilesOptions,
  GroupOptions,
  InputFieldMap,
  ListOptions,
  NewValuesOf,
  NumberFormat,
  NumberOptions,
  OnDelete,
  OnlyIfCondition,
  RecordValuesOf,
  TextOptions,
  ValueOf,
  ValuesOf,
};

declare const valueType: unique symbol;

/** The kinds of fields: what decides a field's form field, its column, its filter, its sort and its check. */
type FieldKind =
  | 'text'
  | 'longText'
  | 'email'
  | 'url'
  | 'password'
  | 'number'
  | 'boolean'
  | 'choice'
  | 'date'
  | 'dateTime'
  | 'time'
  | 'files'
  | 'belongsTo'
  | 'count'
  | 'group'
  | 'list';

/**
 * Whether a field has a value: `always` (a boolean, a list, a group, a choice of several), `required` (the mark `*`),
 * or `optional` (`undefined` while empty).
 */
type FieldPresence = 'always' | 'required' | 'optional';

/** What a number counts, for how it shows: bytes (`1.4 MB`), minutes (`45 min`), money of a currency (`€12.50`). */
type NumberFormat = 'bytes' | 'minutes' | { readonly currency: string };

/** What a deleted record does to the records that belong to it: refuse, delete them too, or clear their field. */
type OnDelete = 'restrict' | 'cascade' | 'clear';

/**
 * A rule of the app's own: the message (a text key of the app's, or a text) when the value is wrong, else
 * `undefined`. Called only with a value (not while empty), with the form's other values.
 */
type FieldCheck<V> = (value: V, values: Readonly<Record<string, unknown>>) => string | undefined;

/** Whether a field is asked for, by the other values of its form or its record (`onlyIf()`). */
type OnlyIfCondition = (values: Readonly<Record<string, unknown>>) => boolean;

/** A file as the files' port knows it (`FileStore`). */
type FileRef = {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly size: number;
  readonly uploadedBy: string;
  readonly uploadedAt: Temporal.Instant;
};

/**
 * A field of a form or an entity: what a builder (`text()`, `belongsTo()`, …) gives. `V` is its value's type, `P`
 * whether it has one, `C` whether the backend computes it (read only, never in a form).
 */
type FieldSpec<V = unknown, P extends FieldPresence = FieldPresence, C extends boolean = boolean> = {
  readonly kind: FieldKind;
  readonly presence: P;
  readonly computed: C;
  /** Shown, never edited (e.g. a status an action sets). */
  readonly readOnly: boolean;
  /** The value of a new record. */
  readonly default?: V;
  /** Unique among the entity's records: the backend checks it. */
  readonly unique: boolean;
  /** A text's limits. */
  readonly minLength?: number;
  readonly maxLength?: number;
  /** The lines a long text's field has at least. */
  readonly rows?: number;
  /** A number's limits and step. */
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly format?: NumberFormat;
  /** A choice's values, in their order (a choice sorts by it). */
  readonly values?: readonly string[];
  /** A choice's badge per value. */
  readonly tones?: Readonly<Record<string, ChoiceTone>>;
  /** A choice or a relation of several values. */
  readonly multiple: boolean;
  /** A date and time with its time zone (`Temporal.ZonedDateTime`). */
  readonly zone: boolean;
  /** A relation's or a count's other entity. */
  readonly target?: () => AnyEntity;
  /** A count's field of the other entity that points here. */
  readonly via?: string;
  readonly onDelete?: OnDelete;
  /** A group's or a list's fields. */
  readonly fields?: FieldMap;
  /** A group whose fields' `required` always counts, not only once one of them is filled. */
  readonly requiredGroup?: boolean;
  /** A list's and files' limits, a list's look. */
  readonly minItems?: number;
  readonly maxItems?: number;
  readonly display?: 'table' | 'stack';
  /** A choice's label per value, where the app's texts are not its source. */
  label?(value: string, locale: string): string;
  check?(value: V, values: Readonly<Record<string, unknown>>): string | undefined;
  /** Only asked for while this holds (`onlyIf()`): else it has no value, and shows nowhere. */
  readonly onlyIf?: OnlyIfCondition;
  /** Only for the types: the value's type. */
  readonly [valueType]?: V;
};

/** Any field. */
type AnyFieldSpec = FieldSpec<unknown, FieldPresence, boolean>;

/** Fields by their names: a form's or an entity's (`fields({ … })`). */
type FieldMap = Readonly<Record<string, AnyFieldSpec>>;

/** Fields a form edits: none computed. */
type InputFieldMap = Readonly<Record<string, FieldSpec<unknown, FieldPresence, false>>>;

/** Options of every field type. */
type FieldOptions<V> = {
  required?: boolean;
  default?: V;
  readOnly?: boolean;
  unique?: boolean;
  check?: FieldCheck<V>;
};

type TextOptions = FieldOptions<string> & { minLength?: number; maxLength?: number; rows?: number };

type NumberOptions = FieldOptions<number> & {
  min?: number;
  max?: number;
  step?: number;
  format?: NumberFormat;
};

/** What a choice's value means, as the color of its badge. */
type ChoiceTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

type ChoiceOptions<V extends string> = FieldOptions<V> & {
  multiple?: boolean;
  tones?: Partial<Record<V, ChoiceTone>>;
  /** The label of a value, in place of the app's texts: a country's name by `Intl`. */
  label?: (value: V, locale: string) => string;
};

type DateTimeOptions<V> = FieldOptions<V> & { zone?: boolean };

type BelongsToOptions = FieldOptions<string> & { multiple?: boolean; onDelete?: OnDelete };

type FilesOptions = FieldOptions<readonly FileRef[]> & { max?: number };

type GroupOptions = { required?: boolean };

type ListOptions = { min?: number; max?: number; display?: 'table' | 'stack' };

/** A field's value. */
type ValueOf<S> = S extends FieldSpec<infer V, FieldPresence, boolean> ? V : never;

type Simplify<T> = { [K in keyof T]: T[K] } & {};

type KeysWith<F, P> = { [K in keyof F]: F[K] extends { readonly presence: P } ? K : never }[keyof F];

type Present<F> = { readonly [K in KeysWith<F, 'always' | 'required'>]: ValueOf<F[K]> };

type Optional<F> = { readonly [K in KeysWith<F, 'optional'>]?: ValueOf<F[K]> | undefined };

type Editable<F> = { [K in keyof F as F[K] extends { readonly computed: false } ? K : never]: F[K] };

/** The values of a form: its fields' values, an optional field's may be missing. */
type ValuesOf<F> = Simplify<Present<Editable<F>> & Optional<Editable<F>>>;

/**
 * The values of a new record: those of a form, where only the required ones are needed (a boolean, a list, a group get
 * their empty value; a field its default).
 */
type NewValuesOf<F> = Simplify<
  & { readonly [K in KeysWith<Editable<F>, 'required'>]: ValueOf<F[K]> }
  & { readonly [K in KeysWith<Editable<F>, 'always' | 'optional'>]?: ValueOf<F[K]> | undefined }
>;

/** The values of a record: those of a form and the computed ones. */
type RecordValuesOf<F> = Simplify<Present<F> & Optional<F>>;

/** The paths of the fields: their names, and a group's fields as `group.field`. */
type FieldPath<F> = {
  [K in keyof F & string]: F[K] extends { readonly kind: 'group'; readonly fields?: infer G }
    ? K | `${K}.${keyof G & string}`
    : K;
}[keyof F & string];
