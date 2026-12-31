import type {
  BareState,
  CommonOptions,
  Field,
  FieldData,
  FieldKind,
  Fields,
  FieldValue,
  Flag,
  Id,
  IdType,
  InnerOf,
  Many,
  NumberFormat,
  OnDelete,
  PresenceIn,
  PresenceOf,
  SecretIn,
  StateOf,
  States,
  ValueCheck,
  Values,
} from '../api/index.js';

export {
  belongsTo,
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
  password,
  text,
  time,
  url,
};

/** The options of a field with one value. */
type Options<V, R extends boolean, D, S extends boolean> = CommonOptions<R, S> & {
  unique?: boolean;
  default?: D;
  check?: ValueCheck<V>;
};

type TextOptions<R extends boolean, D, S extends boolean> = Options<string, R, D, S> & {
  minLength?: number;
  maxLength?: number;
};

type Single<V, R, D, S extends boolean> = Field<V, PresenceOf<R, D>, false, never, Flag<S>>;

// A list of values is always there; a new record needs to be given one only where it may not be empty.
type OneOrMany<V, R, D, M, S extends boolean> = Field<
  Many<M, V>,
  M extends true ? (R extends true ? 'required' : 'initial') : PresenceOf<R, D>,
  false,
  never,
  Flag<S>
>;

// What every field has, and its options; typed by its builder.
function fieldOf<F>(kind: FieldKind, options: object = {}): F {
  const defaults = {
    required: false,
    computed: false,
    readOnly: false,
    unique: false,
    restricted: false,
    multiple: false,
  };

  return Object.freeze({ kind, ...defaults, ...options }) satisfies FieldData as F;
}

/** A line of text. */
function text<
  const R extends boolean = false,
  const D extends string | undefined = undefined,
  const S extends boolean = false,
>(options?: TextOptions<R, D, S>): Single<string, R, D, S> {
  return fieldOf('text', options);
}

/** A text of several lines. */
function longText<
  const R extends boolean = false,
  const D extends string | undefined = undefined,
  const S extends boolean = false,
>(options?: TextOptions<R, D, S>): Single<string, R, D, S> {
  return fieldOf('longText', options);
}

/** An email address. */
function email<
  const R extends boolean = false,
  const D extends string | undefined = undefined,
  const S extends boolean = false,
>(options?: TextOptions<R, D, S>): Single<string, R, D, S> {
  return fieldOf('email', options);
}

/** A web address, with its protocol. */
function url<
  const R extends boolean = false,
  const D extends string | undefined = undefined,
  const S extends boolean = false,
>(options?: TextOptions<R, D, S>): Single<string, R, D, S> {
  return fieldOf('url', options);
}

/** A password: for an action's parameters or a form, not for a record. */
function password<const R extends boolean = false>(
  options?: { required?: R; minLength?: number; maxLength?: number; check?: ValueCheck<string> },
): Single<string, R, undefined, false> {
  return fieldOf('password', options);
}

/** A number; `step`: what a form's buttons add, no rule. */
function number<
  const R extends boolean = false,
  const D extends number | undefined = undefined,
  const S extends boolean = false,
>(
  options?: Options<number, R, D, S> & { min?: number; max?: number; step?: number; format?: NumberFormat },
): Single<number, R, D, S> {
  return fieldOf('number', options);
}

/** Yes or no: `false` where nothing else is said. */
function boolean<const S extends boolean = false>(
  options?: { default?: boolean; readOnly?: boolean; restricted?: S },
): Field<boolean, 'initial', false, never, Flag<S>> {
  return fieldOf('boolean', options);
}

/** One of the values, or with `multiple` several of them; sorted by their order. */
function choice<
  const V extends string,
  const R extends boolean = false,
  const D extends V | undefined = undefined,
  const M extends boolean = false,
  const S extends boolean = false,
>(
  values: readonly V[],
  options?: Options<V, R, D, S> & { multiple?: M },
): OneOrMany<V, R, D, M, S> {
  return fieldOf('choice', { ...options, values });
}

/** A day (`Temporal.PlainDate`). */
function date<
  const R extends boolean = false,
  D extends Temporal.PlainDate | undefined = undefined,
  const S extends boolean = false,
>(options?: Options<Temporal.PlainDate, R, D, S>): Single<Temporal.PlainDate, R, D, S> {
  return fieldOf('date', options);
}

type Moment<Z> = Z extends true ? Temporal.ZonedDateTime : Temporal.PlainDateTime;

/** A day with a time (`Temporal.PlainDateTime`); with `zone` a moment (`Temporal.ZonedDateTime`). */
function dateTime<
  const R extends boolean = false,
  D extends Temporal.PlainDateTime | Temporal.ZonedDateTime | undefined = undefined,
  const S extends boolean = false,
  const Z extends boolean = false,
>(
  options?: Options<Moment<Z>, R, D & (Moment<Z> | undefined), S> & { zone?: Z },
): Single<Moment<Z>, R, D, S> {
  return fieldOf('dateTime', options);
}

/** A time of the day (`Temporal.PlainTime`). */
function time<
  const R extends boolean = false,
  D extends Temporal.PlainTime | undefined = undefined,
  const S extends boolean = false,
>(options?: Options<Temporal.PlainTime, R, D, S>): Single<Temporal.PlainTime, R, D, S> {
  return fieldOf('time', options);
}

type RelationOptions<R extends boolean, M, S extends boolean> = CommonOptions<R, S> & {
  unique?: boolean;
  multiple?: M;
  /** What happens here when the other record is deleted: `restrict` (the default) refuses it. */
  onDelete?: OnDelete;
  /** The other direction's name, where two fields point to the same entity. */
  inverse?: string;
};

/** Another record, by its id. */
function belongsTo<
  const N extends string,
  const R extends boolean = false,
  const M extends boolean = false,
  const S extends boolean = false,
>(target: IdType<N>, options?: RelationOptions<R, M, S>): OneOrMany<Id<N>, R, undefined, M, S> {
  return fieldOf('belongsTo', { onDelete: 'restrict', ...options, target: target.name });
}

/** Fields that belong together (an address): always an object, whose fields may be empty. */
function group<const G extends Fields>(
  fields: G,
): Field<Values<G>, object extends Values<G> ? 'initial' : 'required', false, G> {
  return fieldOf('group', { fields });
}

/** Parts of the record, without a life of their own: saved with the whole (an invoice's lines). */
function list<const G extends Fields>(
  fields: G,
  { min, max }: { min?: number; max?: number } = {},
): Field<readonly Values<G>[], 'initial', false, never> {
  return fieldOf('list', {
    fields,
    ...(min === undefined ? {} : { minItems: min }),
    ...(max === undefined ? {} : { maxItems: max }),
  });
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
function oneOf<const T extends States, const D extends NoInfer<BareState<T>> | undefined = undefined>(
  states: T,
  options: { default?: D; readOnly?: boolean } = {},
): Field<StateOf<T>, [D] extends [undefined] ? 'required' : 'initial', false, StateFields<T>> {
  const { default: start, ...rest } = options;

  for (const [name, fields] of Object.entries(states)) {
    if (name === 'is' || 'is' in fields) {
      throw new Error('No state and no field of one is named "is": that is the state\'s name in its value.');
    }
  }

  return fieldOf('oneOf', {
    ...rest,
    states,
    required: true,
    ...(start === undefined ? {} : { default: { is: start } }),
  });
}

const byServer = { computed: true, readOnly: true, required: true };

const fileFields = Object.freeze({
  id: fieldOf<Field<string, 'required', true, never, false>>('text', byServer),
  name: text({ required: true }),
  type: fieldOf<Field<string, 'required', true, never, false>>('text', byServer),
  size: fieldOf<Field<number, 'required', true, never, false>>('number', { ...byServer, format: 'bytes' }),
  uploadedAt: fieldOf<Field<Temporal.Instant, 'required', true, never, false>>('instant', byServer),
  uploadedBy: fieldOf<Field<string, 'required', true, never, false>>('text', byServer),
});

/** A file: read like a group, of which only `name` can be changed. */
function file<const R extends boolean = false, const S extends boolean = false>(
  options?: CommonOptions<R, S>,
): Field<Values<typeof fileFields>, PresenceOf<R, undefined>, false, typeof fileFields, Flag<S>> {
  return fieldOf('file', { ...options, fields: fileFields });
}

/** A value that is computed, of any type; its formula is beside the entity (`formulas()`). */
function computed<F extends Field>(
  field: F,
): Field<FieldValue<F>, PresenceIn<F>, true, InnerOf<F>, SecretIn<F>> {
  return fieldOf(field.kind, { ...field, computed: true, readOnly: true });
}
