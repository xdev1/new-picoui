import type { Named, Result } from './values.js';

export type {
  BareState,
  CommonOptions,
  ComputedKeys,
  Field,
  FieldData,
  FieldKind,
  Fields,
  FieldValue,
  Flag,
  FreeKeys,
  InnerOf,
  Many,
  NumberFormat,
  OnDelete,
  Presence,
  PresenceIn,
  PresenceOf,
  RestrictedKeys,
  SecretIn,
  SeenValues,
  StateOf,
  States,
  ValueCheck,
  Values,
  ValueType,
};

declare const type: unique symbol;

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
  | 'instant'
  | 'belongsTo'
  | 'group'
  | 'list'
  | 'oneOf'
  | 'file';

/**
 * Whether a field has a value: `required` always, and a new record needs it; `initial` always, a new record has one by
 * itself (a default, an empty list); `optional` maybe.
 */
type Presence = 'required' | 'initial' | 'optional';

/** What a number means, not how it looks. */
type NumberFormat = 'bytes' | 'minutes' | { readonly currency: string };

/** What a deleted record does to those that point to it: refuse, delete them too, or empty their field. */
type OnDelete = 'restrict' | 'cascade' | 'clear';

/** A check of one value: a code of what is wrong (the key of its text), or `undefined`. Not called without a value. */
type ValueCheck<V> = (value: V) => string | undefined;

/** A field as it is read at run time. */
type FieldData = {
  readonly kind: FieldKind;
  /** It may not be empty. */
  readonly required: boolean;
  readonly computed: boolean;
  /** Set by the server's own code only. */
  readonly readOnly: boolean;
  /** Unique among the entity's records. */
  readonly unique: boolean;
  /** Not everybody who reads the record sees it. */
  readonly restricted: boolean;
  /** A list of values. */
  readonly multiple: boolean;
  /** A new record's value. */
  readonly default?: unknown;
  readonly check?: ValueCheck<never>;
  /** The name of its value type. */
  readonly valueType?: string;
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly format?: NumberFormat;
  /** A choice's values, in their order. */
  readonly values?: readonly string[];
  /** A date and time with its time zone. */
  readonly zone?: boolean;
  /** A relation's other entity, by its name. */
  readonly target?: string;
  readonly onDelete?: OnDelete;
  /** The name of the other direction, where two fields point to the same entity. */
  readonly inverse?: string;
  /** A group's, a list's or a file's fields. */
  readonly fields?: Fields;
  /** The fields of each state. */
  readonly states?: States;
  readonly minItems?: number;
  readonly maxItems?: number;
};

/**
 * A field: `V` its value, `P` whether it has one, `C` whether it is computed, `G` the fields within it (a group's), `S`
 * whether it is restricted.
 */
type Field<
  // biome-ignore lint/suspicious/noExplicitAny: a field of any value, in both directions of its functions.
  V = any,
  P extends Presence = Presence,
  C extends boolean = boolean,
  // biome-ignore lint/suspicious/noExplicitAny: likewise.
  G = any,
  S extends boolean = boolean,
> = FieldData & {
  readonly [type]: {
    readonly value: V;
    readonly presence: P;
    readonly computed: C;
    readonly inner: G;
    readonly secret: S;
  };
};

type Fields = Readonly<Record<string, Field>>;

type FieldValue<F extends Field> = F[typeof type]['value'];

/** The fields within a field (a group's, a state's), `never` without any. */
type InnerOf<F extends Field> = F[typeof type]['inner'];

type PresenceIn<F extends Field> = F[typeof type]['presence'];

type SecretIn<F extends Field> = F[typeof type]['secret'];

/** Of an option that was given or not: `false` unless it is `true`. */
type Flag<S> = [S] extends [true] ? true : false;

type KeysWith<F extends Fields, What extends 'presence' | 'computed' | 'secret', X> = {
  [K in keyof F]: F[K][typeof type][What] extends X ? K : never;
}[keyof F];

type ComputedKeys<F extends Fields> = KeysWith<F, 'computed', true>;

type FreeKeys<F extends Fields> = KeysWith<F, 'computed', false>;

type RestrictedKeys<F extends Fields> = KeysWith<F, 'secret', true>;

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
type CommonOptions<R extends boolean, S extends boolean> = {
  /** It may not be empty. */
  required?: R;
  /** Set by the server's own code only. */
  readOnly?: boolean;
  /** Not everybody who reads the record sees it: the server's access says who. */
  restricted?: S;
};

/** A type of the app's own, with its check: as a field (`Role({ required: true })`), and for its values. */
type ValueType<N extends string, X> = {
  <
    const R extends boolean = false,
    const D extends X | undefined = undefined,
    const M extends boolean = false,
    const S extends boolean = false,
  >(
    options?: CommonOptions<R, S> & { unique?: boolean; default?: D; multiple?: M },
  ): Field<
    Many<M, Named<N, X>>,
    M extends true ? (R extends true ? 'required' : 'initial') : PresenceOf<R, D>,
    false,
    never,
    Flag<S>
  >;
  /** A value of the app's own code; a wrong one throws. */
  of(value: X): Named<N, X>;
  /** A value from outside. */
  parse(value: unknown): Result<Named<N, X>>;
};
