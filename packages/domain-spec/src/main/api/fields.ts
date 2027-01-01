import type { Named, Result } from './values.js';

export type {
  BareState,
  ChoiceFieldData,
  CommonFieldData,
  CommonOptions,
  ComputedKeys,
  DateTimeFieldData,
  Field,
  FieldData,
  FieldKind,
  Fields,
  FieldTraits,
  FieldValue,
  Flag,
  FreeKeys,
  GroupFieldData,
  InnerOf,
  ListFieldData,
  Many,
  NumberFieldData,
  NumberFormat,
  OnDelete,
  PlainFieldData,
  Presence,
  PresenceIn,
  PresenceOf,
  ReadOnlyIn,
  RelationFieldData,
  RestrictedIn,
  RestrictedKeys,
  SeenValues,
  StateFieldData,
  StateOf,
  States,
  TextFieldData,
  ValueCheck,
  ValueFieldData,
  ValueOptions,
  Values,
  ValueTraits,
  ValueType,
  WritableKeys,
};

declare const type: unique symbol;

type FieldKind = FieldData['kind'];

/**
 * Whether a field has a value: `required` always, and a new record needs it; `initial` always, a new record has one by
 * itself (a default, an empty list); `optional` maybe.
 */
type Presence = 'required' | 'initial' | 'optional';

/** What a number means, not how it looks. */
type NumberFormat = 'bytes' | 'minutes' | { readonly currency: string };

/**
 * What a deleted record does to those that point to it: refuse, delete them too (its parts), or
 * empty their field.
 */
type OnDelete = 'restrict' | 'cascade' | 'clear';

/**
 * The checks of one value, each by its name: the code of what is wrong (the key of its text) where
 * its test gives `false`. Not called without a value; the first that fails is told.
 */
type ValueCheck<V> = Readonly<Record<string, (value: V) => boolean>>;

/** What every field says. */
type CommonFieldData = {
  /** It may not be empty. */
  readonly required: boolean;
  readonly computed: boolean;
  /** Set by the engine's own code only. */
  readonly readOnly: boolean;
  /** Not everybody who reads the record sees it. */
  readonly restricted: boolean;
};

/** What a field of one value says, or of several of them. */
type ValueFieldData = CommonFieldData & {
  /** Unique among the entity's records. */
  readonly unique: boolean;
  /** A new record's value. */
  readonly default?: unknown;
  readonly check?: ValueCheck<never>;
  /** The name of its value type. */
  readonly valueType?: string;
};

type TextFieldData = ValueFieldData & {
  readonly kind: 'text' | 'longText' | 'email' | 'url' | 'password';
  readonly minLength?: number;
  readonly maxLength?: number;
};

type NumberFieldData = ValueFieldData & {
  readonly kind: 'number';
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly format?: NumberFormat;
};

type ChoiceFieldData = ValueFieldData & {
  readonly kind: 'choice';
  /** Its values, in their order. */
  readonly values: readonly string[];
  /** A list of values. */
  readonly multiple: boolean;
};

type RelationFieldData = ValueFieldData & {
  readonly kind: 'relation';
  /** The other entity, by its name. */
  readonly target: string;
  /** `cascade`: this record is a part of the other one (`partOf`). */
  readonly onDelete: OnDelete;
  /** A list of records. */
  readonly multiple: boolean;
};

type PlainFieldData = ValueFieldData & { readonly kind: 'boolean' | 'date' | 'time' | 'instant' };

type DateTimeFieldData = ValueFieldData & {
  readonly kind: 'dateTime';
  /** With its time zone. */
  readonly zone: boolean;
};

type GroupFieldData = CommonFieldData & {
  readonly kind: 'group' | 'file';
  /** The fields within it. */
  readonly fields: Fields;
};

type ListFieldData = CommonFieldData & {
  readonly kind: 'list';
  /** The fields of each part. */
  readonly fields: Fields;
  readonly minItems?: number;
  readonly maxItems?: number;
};

type StateFieldData = CommonFieldData & {
  readonly kind: 'oneOf';
  /** The fields of each state. */
  readonly states: States;
  /** A new record's state. */
  readonly default?: { readonly is: string };
};

/** A field as it is read at run time: by its `kind`, what a field of that kind says. */
type FieldData =
  | TextFieldData
  | NumberFieldData
  | ChoiceFieldData
  | RelationFieldData
  | PlainFieldData
  | DateTimeFieldData
  | GroupFieldData
  | ListFieldData
  | StateFieldData;

/** What the compiler knows of a field besides its value. */
type FieldTraits = {
  /** Whether it has a value. */
  readonly presence: Presence;
  readonly computed: boolean;
  /** The fields within it (a group's, a state's), `never` without any. */
  // biome-ignore lint/suspicious/noExplicitAny: the fields of any field, in both directions of its functions.
  readonly inner: any;
  readonly restricted: boolean;
  readonly readOnly: boolean;
};

/** A field: `V` its value, `T` what else the compiler knows of it. */
type Field<
  // biome-ignore lint/suspicious/noExplicitAny: a field of any value, in both directions of its functions.
  V = any,
  T extends FieldTraits = FieldTraits,
> = FieldData & { readonly [type]: { readonly value: V } & T };

/** The traits of a field of a value that is given or computed, with nothing within it. */
type ValueTraits<P extends Presence, S extends boolean, W extends boolean> = {
  readonly presence: P;
  readonly computed: false;
  readonly inner: never;
  readonly restricted: S;
  readonly readOnly: W;
};

type Fields = Readonly<Record<string, Field>>;

type FieldValue<F extends Field> = F[typeof type]['value'];

/** The fields within a field (a group's, a state's), `never` without any. */
type InnerOf<F extends Field> = F[typeof type]['inner'];

type PresenceIn<F extends Field> = F[typeof type]['presence'];

type RestrictedIn<F extends Field> = F[typeof type]['restricted'];

type ReadOnlyIn<F extends Field> = F[typeof type]['readOnly'];

/** Of an option that was given or not: `false` unless it is `true`. */
type Flag<S> = [S] extends [true] ? true : false;

type KeysWith<F extends Fields, What extends 'presence' | 'computed' | 'restricted' | 'readOnly', X> = {
  [K in keyof F]: F[K][typeof type][What] extends X ? K : never;
}[keyof F];

type ComputedKeys<F extends Fields> = KeysWith<F, 'computed', true>;

type FreeKeys<F extends Fields> = KeysWith<F, 'computed', false>;

type RestrictedKeys<F extends Fields> = KeysWith<F, 'restricted', true>;

/** The fields a user may set: neither computed nor the engine's own. */
type WritableKeys<F extends Fields> = Exclude<FreeKeys<F>, KeysWith<F, 'readOnly', true>>;

/** The values of fields, the computed ones too. */
type Values<F extends Fields> =
  & {
    readonly [K in keyof F as F[K][typeof type]['presence'] extends 'optional' ? never : K]: FieldValue<F[K]>;
  }
  & {
    readonly [K in keyof F as F[K][typeof type]['presence'] extends 'optional' ? K : never]?:
      | FieldValue<F[K]>
      | undefined;
  };

/** The values as a user sees them: a restricted one may be hidden. */
type SeenValues<F extends Fields> =
  & Pick<Values<F>, Exclude<keyof Values<F>, RestrictedKeys<F>>>
  & { readonly [K in RestrictedKeys<F>]?: FieldValue<F[K]> | undefined };

type States = Readonly<Record<string, Fields>>;

type StateOf<S extends States> = { [K in keyof S]: { readonly is: K } & Values<S[K]> }[keyof S];

/** The states that need no value: only one of them can be a new record's. */
type BareState<S extends States> = { [K in keyof S]: object extends Values<S[K]> ? K : never }[keyof S];

type PresenceOf<R, D> = R extends true ? ([D] extends [undefined] ? 'required' : 'initial') : 'optional';

type Many<M, X> = M extends true ? readonly X[] : X;

/** The options of every field; each of the type's own is a parameter, so the others are typed by their place. */
type CommonOptions<S extends boolean, W extends boolean> = {
  /** Set by the engine's own code only. */
  readOnly?: W;
  /** Not everybody who reads the record sees it: the engine's access says who. */
  restricted?: S;
};

/** Those of a field that may be empty. */
type ValueOptions<R extends boolean, S extends boolean, W extends boolean> = CommonOptions<S, W> & {
  /** It may not be empty. */
  required?: R;
};

/** A type of the app's own, with its check: as a field (`Role({ required: true })`), and for its values. */
type ValueType<N extends string, X> = {
  <
    const R extends boolean = false,
    const D extends X | undefined = undefined,
    const M extends boolean = false,
    const S extends boolean = false,
    const W extends boolean = false,
  >(
    options?: ValueOptions<R, S, W> & {
      unique?: boolean;
      default?: D;
      /** Several of them: only of a type over a choice. */
      multiple?: string extends X ? never : [X] extends [string] ? M : never;
    },
  ): Field<
    Many<M, Named<N, X>>,
    ValueTraits<M extends true ? (R extends true ? 'required' : 'initial') : PresenceOf<R, D>, Flag<S>, Flag<W>>
  >;
  /** A value of the app's own code; a wrong one throws. */
  of(value: X): Named<N, X>;
  /** A value from outside. */
  parse(value: unknown): Result<Named<N, X>>;
};
