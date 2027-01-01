import type {
  BareState,
  CommonOptions,
  Field,
  FieldData,
  Fields,
  FieldValue,
  Flag,
  Id,
  IdType,
  InnerOf,
  Many,
  NumberFormat,
  PresenceIn,
  PresenceOf,
  RestrictedIn,
  StateOf,
  States,
  Today,
  ValueCheck,
  ValueOptions,
  Values,
  ValueTraits,
} from '../api/index.js';

export {
  boolean,
  choice,
  computed,
  date,
  dateTime,
  email,
  file,
  group,
  list,
  longText,
  number,
  oneOf,
  partOf,
  password,
  refersTo,
  text,
  time,
  url,
};

/** The options of a field with one value. */
type Options<V, R extends boolean, D, S extends boolean, W extends boolean> = ValueOptions<R, S, W> & {
  unique?: boolean;
  default?: D;
  check?: ValueCheck<V>;
};

type TextOptions<R extends boolean, D, S extends boolean, W extends boolean> = Options<string, R, D, S, W> & {
  minLength?: number;
  maxLength?: number;
};

type Single<V, R, D, S extends boolean, W extends boolean> = Field<V, ValueTraits<PresenceOf<R, D>, Flag<S>, Flag<W>>>;

// A list of values is always there; a new record needs to be given one only where it may not be empty.
type OneOrMany<V, R, D, M, S extends boolean, W extends boolean> = Field<
  Many<M, V>,
  ValueTraits<M extends true ? (R extends true ? 'required' : 'initial') : PresenceOf<R, D>, Flag<S>, Flag<W>>
>;

/** A field with fields within it. */
type Within<V, P extends 'required' | 'initial' | 'optional', G, S extends boolean, W extends boolean> = Field<V, {
  readonly presence: P;
  readonly computed: false;
  readonly inner: G;
  readonly restricted: Flag<S>;
  readonly readOnly: Flag<W>;
}>;

// What every field says where its options say nothing.
const common = { required: false, computed: false, readOnly: false, restricted: false } as const;

const ofValue = { ...common, unique: false } as const;

// Typed by its builder.
const fieldOf = <F>(data: FieldData): F => Object.freeze(data) as F;

/** A line of text. */
function text<
  const R extends boolean = false,
  const D extends string | undefined = undefined,
  const S extends boolean = false,
  const W extends boolean = false,
>(options?: TextOptions<R, D, S, W>): Single<string, R, D, S, W> {
  return fieldOf({ ...ofValue, ...options, kind: 'text' });
}

/** A text of several lines. */
function longText<
  const R extends boolean = false,
  const D extends string | undefined = undefined,
  const S extends boolean = false,
  const W extends boolean = false,
>(options?: TextOptions<R, D, S, W>): Single<string, R, D, S, W> {
  return fieldOf({ ...ofValue, ...options, kind: 'longText' });
}

/** An email address. */
function email<
  const R extends boolean = false,
  const D extends string | undefined = undefined,
  const S extends boolean = false,
  const W extends boolean = false,
>(options?: TextOptions<R, D, S, W>): Single<string, R, D, S, W> {
  return fieldOf({ ...ofValue, ...options, kind: 'email' });
}

/** A web address, with its protocol. */
function url<
  const R extends boolean = false,
  const D extends string | undefined = undefined,
  const S extends boolean = false,
  const W extends boolean = false,
>(options?: TextOptions<R, D, S, W>): Single<string, R, D, S, W> {
  return fieldOf({ ...ofValue, ...options, kind: 'url' });
}

/** A password: for an action's parameters or a form, not for a record. */
function password<const R extends boolean = false>(
  options?: { required?: R; minLength?: number; maxLength?: number; check?: ValueCheck<string> },
): Single<string, R, undefined, false, false> {
  return fieldOf({ ...ofValue, ...options, kind: 'password' });
}

/** A number; `step`: what a form's buttons add, no rule. */
function number<
  const R extends boolean = false,
  const D extends number | undefined = undefined,
  const S extends boolean = false,
  const W extends boolean = false,
>(
  options?: Options<number, R, D, S, W> & { min?: number; max?: number; step?: number; format?: NumberFormat },
): Single<number, R, D, S, W> {
  return fieldOf({ ...ofValue, ...options, kind: 'number' });
}

/** Yes or no: `false` where nothing else is said. */
function boolean<const S extends boolean = false, const W extends boolean = false>(
  options?: CommonOptions<S, W> & { default?: boolean },
): Field<boolean, ValueTraits<'initial', Flag<S>, Flag<W>>> {
  return fieldOf({ ...ofValue, ...options, kind: 'boolean' });
}

/** One of the values, or with `multiple` several of them; sorted by their order. */
function choice<
  const V extends string,
  const R extends boolean = false,
  const D extends V | undefined = undefined,
  const M extends boolean = false,
  const S extends boolean = false,
  const W extends boolean = false,
>(
  values: readonly V[],
  options?: Options<V, R, D, S, W> & { multiple?: M },
): OneOrMany<V, R, D, M, S, W> {
  return fieldOf({ ...ofValue, multiple: false, ...options, kind: 'choice', values });
}

/** A day (`Temporal.PlainDate`); `default: today` is the business's day when the record is made. */
function date<
  const R extends boolean = false,
  D extends Temporal.PlainDate | Today | undefined = undefined,
  const S extends boolean = false,
  const W extends boolean = false,
>(options?: Options<Temporal.PlainDate, R, D, S, W>): Single<Temporal.PlainDate, R, D, S, W> {
  return fieldOf({ ...ofValue, ...options, kind: 'date' });
}

type Moment<Z> = Z extends true ? Temporal.ZonedDateTime : Temporal.PlainDateTime;

/** A day with a time (`Temporal.PlainDateTime`); with `zone` a moment (`Temporal.ZonedDateTime`). */
function dateTime<
  const R extends boolean = false,
  D extends Temporal.PlainDateTime | Temporal.ZonedDateTime | undefined = undefined,
  const S extends boolean = false,
  const Z extends boolean = false,
  const W extends boolean = false,
>(
  options?: Options<Moment<Z>, R, D & (Moment<Z> | undefined), S, W> & { zone?: Z },
): Single<Moment<Z>, R, D, S, W> {
  return fieldOf({ ...ofValue, zone: false, ...options, kind: 'dateTime' });
}

/** A time of the day (`Temporal.PlainTime`). */
function time<
  const R extends boolean = false,
  D extends Temporal.PlainTime | undefined = undefined,
  const S extends boolean = false,
  const W extends boolean = false,
>(options?: Options<Temporal.PlainTime, R, D, S, W>): Single<Temporal.PlainTime, R, D, S, W> {
  return fieldOf({ ...ofValue, ...options, kind: 'time' });
}

/** The options of both relations. */
type RelationOptions<R extends boolean, S extends boolean, W extends boolean> = ValueOptions<R, S, W> & {
  unique?: boolean;
};

type ReferenceOptions<R extends boolean, M, S extends boolean, W extends boolean> = RelationOptions<R, S, W> & {
  multiple?: M;
  /**
   * What happens here when the other record is deleted: `restrict` (the default) refuses it,
   * `clear` empties this field, so not a required one. A record that goes with the other one is a
   * part of it (`partOf`).
   */
  onDelete?: R extends true ? 'restrict' : 'restrict' | 'clear';
};

/** Another record, by its id: a reference, each of the two lives on its own. */
function refersTo<
  const N extends string,
  const R extends boolean = false,
  const M extends boolean = false,
  const S extends boolean = false,
  const W extends boolean = false,
>(target: IdType<N>, options?: ReferenceOptions<R, M, S, W>): OneOrMany<Id<N>, R, undefined, M, S, W> {
  return fieldOf({
    ...ofValue,
    multiple: false,
    onDelete: 'restrict',
    ...options,
    kind: 'relation',
    target: target.name,
  });
}

/**
 * The record this one is a part of, by its id: it goes with it when that one is deleted. Required
 * where nothing else is said: `required: false` for a part of one of several wholes, or of a tree
 * (`parent: partOf(FolderId, { required: false })`).
 */
function partOf<
  const N extends string,
  const R extends boolean = true,
  const S extends boolean = false,
  const W extends boolean = false,
>(target: IdType<N>, options?: RelationOptions<R, S, W>): Single<Id<N>, R, undefined, S, W> {
  return fieldOf({
    ...ofValue,
    required: true,
    ...options,
    kind: 'relation',
    target: target.name,
    multiple: false,
    onDelete: 'cascade',
  });
}

/** Fields that belong together (an address): always an object, whose fields may be empty. */
function group<const G extends Fields, const S extends boolean = false, const W extends boolean = false>(
  fields: G,
  options?: CommonOptions<S, W>,
): Within<Values<G>, object extends Values<G> ? 'initial' : 'required', G, S, W> {
  return fieldOf({ ...common, ...options, kind: 'group', fields });
}

/** Parts of the record, without a life of their own: saved with the whole (an invoice's lines). */
function list<const G extends Fields, const S extends boolean = false, const W extends boolean = false>(
  fields: G,
  options?: CommonOptions<S, W> & { minItems?: number; maxItems?: number },
): Within<readonly Values<G>[], 'initial', never, S, W> {
  return fieldOf({ ...common, ...options, kind: 'list', fields });
}

type NameIn<T extends States> = { [K in keyof T]: keyof T[K] }[keyof T] & string;

// Each field of a state by its name; one that two states have is either.
type StateFields<T extends States> = {
  [P in NameIn<T>]: { [K in keyof T]: P extends keyof T[K] ? T[K][P] : never }[keyof T];
};

/**
 * A state, each with the fields a record has only in it. Its value has the state's name in `is`.
 *
 * ```ts
 * status: oneOf({
 *   planned: {},
 *   cancelled: { reason: longText({ required: true }) },
 * }, { default: 'planned' });
 * ```
 */
function oneOf<
  const T extends States,
  const D extends NoInfer<BareState<T>> | undefined = undefined,
  const S extends boolean = false,
  const W extends boolean = false,
>(
  states: T,
  options: CommonOptions<S, W> & { default?: D } = {},
): Within<StateOf<T>, [D] extends [undefined] ? 'required' : 'initial', StateFields<T>, S, W> {
  const { default: start, ...rest } = options;

  for (const [name, fields] of Object.entries(states)) {
    if (name === 'is' || 'is' in fields) {
      throw new Error('No state and no field of one is named "is": that is the state\'s name in its value.');
    }
  }

  return fieldOf({
    ...common,
    ...rest,
    kind: 'oneOf',
    states,
    required: true,
    ...(start === undefined ? {} : { default: { is: String(start) } }),
  });
}

/** A value only the engine sets. */
type ByEngine<V> = Field<V, {
  readonly presence: 'required';
  readonly computed: true;
  readonly inner: never;
  readonly restricted: false;
  readonly readOnly: true;
}>;

const byEngine = { ...ofValue, computed: true, readOnly: true, required: true } as const;

const fileFields = Object.freeze({
  id: fieldOf<ByEngine<string>>({ ...byEngine, kind: 'text' }),
  name: text({ required: true }),
  type: fieldOf<ByEngine<string>>({ ...byEngine, kind: 'text' }),
  size: fieldOf<ByEngine<number>>({ ...byEngine, kind: 'number', format: 'bytes' }),
  uploadedAt: fieldOf<ByEngine<Temporal.Instant>>({ ...byEngine, kind: 'instant' }),
  uploadedBy: fieldOf<ByEngine<string>>({ ...byEngine, kind: 'text' }),
});

/** A file: read like a group, of which only `name` can be changed. */
function file<
  const R extends boolean = false,
  const S extends boolean = false,
  const W extends boolean = false,
>(
  options?: ValueOptions<R, S, W>,
): Within<Values<typeof fileFields>, PresenceOf<R, undefined>, typeof fileFields, S, W> {
  return fieldOf({ ...common, ...options, kind: 'file', fields: fileFields });
}

/** A value that is computed, of any type; its formula is beside the entity (`formulas()`). */
function computed<F extends Field>(
  field: F,
): Field<FieldValue<F>, {
  readonly presence: PresenceIn<F>;
  readonly computed: true;
  readonly inner: InnerOf<F>;
  readonly restricted: RestrictedIn<F>;
  readonly readOnly: true;
}> {
  return fieldOf({ ...(field as FieldData), computed: true, readOnly: true });
}
