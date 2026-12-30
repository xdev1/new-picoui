import type {
  AnyFieldSpec,
  BelongsToOptions,
  ChoiceOptions,
  DateTimeOptions,
  FieldKind,
  FieldMap,
  FieldOptions,
  FieldPresence,
  FieldSpec,
  FileRef,
  FilesOptions,
  GroupOptions,
  ListOptions,
  NumberOptions,
  OnlyIfCondition,
  TextOptions,
  ValueOf,
  ValuesOf,
} from '../api/index.js';

export {
  belongsTo,
  boolean,
  choice,
  computed,
  count,
  date,
  dateTime,
  email,
  fields,
  files,
  group,
  list,
  longText,
  number,
  onlyIf,
  password,
  text,
  time,
  url,
};

type Spec<V, R> = FieldSpec<V, R extends true ? 'required' : 'optional', false>;

// The option `required`, inferred as its own type: the other options stay typed by their context (`check`).
type RequiredOption<R extends boolean> = { required?: R };

/**
 * Another entity, given late (`() => person`), so entities can point to each other. Typed as returning `void` on
 * purpose: TypeScript then never asks for the other entity's type while it infers this one's, which would be a cycle.
 */
type EntityThunk = () => void;

// What every field has: the options of every type, and the defaults of the rest.
function spec(kind: FieldKind, options: object, extra: object = {}) {
  const { required, default: value, readOnly, unique, check, ...rest } = options as FieldOptions<unknown>;

  return Object.freeze({
    kind,
    presence: required === true ? 'required' : 'optional',
    computed: false,
    readOnly: readOnly === true,
    unique: unique === true,
    multiple: false,
    zone: false,
    ...(value === undefined ? {} : { default: value }),
    ...(check === undefined ? {} : { check }),
    ...rest,
    ...extra,
  });
}

// Several values are always a list, which may be empty unless one is required.
const several = (options: { required?: boolean } = {}) => ({
  presence: options.required === true ? 'required' : 'always',
});

// A builder's result, typed by its options (the value's type and whether it is required).
const as = <S>(value: object) => value as S;

/** The fields of a form or an entity, by name. */
function fields<const F extends FieldMap>(map: F): F {
  return Object.freeze(map);
}

/** A line of text. */
function text<const R extends boolean = false>(options?: TextOptions & RequiredOption<R>): Spec<string, R> {
  return as(spec('text', options ?? {}));
}

/** A text of several lines. */
function longText<const R extends boolean = false>(options?: TextOptions & RequiredOption<R>): Spec<string, R> {
  return as(spec('longText', options ?? {}));
}

/** An email address. */
function email<const R extends boolean = false>(options?: TextOptions & RequiredOption<R>): Spec<string, R> {
  return as(spec('email', options ?? {}));
}

/** A web address: a link in the column. */
function url<const R extends boolean = false>(options?: TextOptions & RequiredOption<R>): Spec<string, R> {
  return as(spec('url', options ?? {}));
}

/** A password: never a column. */
function password<const R extends boolean = false>(options?: TextOptions & RequiredOption<R>): Spec<string, R> {
  return as(spec('password', options ?? {}));
}

/** A number. */
function number<const R extends boolean = false>(options?: NumberOptions & RequiredOption<R>): Spec<number, R> {
  return as(spec('number', options ?? {}));
}

/** Yes or no: always a value (`false` while unchecked). */
function boolean(options?: FieldOptions<boolean>): FieldSpec<boolean, 'always', false> {
  return as(spec('boolean', options ?? {}, { presence: 'always' }));
}

type ChoiceSpec<V extends string, R extends boolean, M extends boolean> = M extends true
  ? FieldSpec<readonly V[], 'always', false>
  : Spec<V, R>;

/** One of the values (with `multiple`, several of them), sorted by their order. */
function choice<const V extends string, const R extends boolean = false, const M extends boolean = false>(
  values: readonly V[],
  options?: ChoiceOptions<V> & RequiredOption<R> & { multiple?: M },
): ChoiceSpec<V, R, M> {
  const multiple = options?.multiple === true;

  return as(spec('choice', options ?? {}, { values, ...(multiple ? several(options) : {}) }));
}

/** A day (`Temporal.PlainDate`). */
function date<const R extends boolean = false>(
  options?: FieldOptions<Temporal.PlainDate> & RequiredOption<R>,
): Spec<Temporal.PlainDate, R> {
  return as(spec('date', options ?? {}));
}

type DateTimeValue<Z> = Z extends true ? Temporal.ZonedDateTime : Temporal.PlainDateTime;

/** A day and a time (`Temporal.PlainDateTime`; with `zone`, a `Temporal.ZonedDateTime`). */
function dateTime<const R extends boolean = false, const Z extends boolean = false>(
  options?: DateTimeOptions<DateTimeValue<Z>> & RequiredOption<R> & { zone?: Z },
): Spec<DateTimeValue<Z>, R> {
  return as(spec('dateTime', options ?? {}));
}

/** A time of the day (`Temporal.PlainTime`). */
function time<const R extends boolean = false>(
  options?: FieldOptions<Temporal.PlainTime> & RequiredOption<R>,
): Spec<Temporal.PlainTime, R> {
  return as(spec('time', options ?? {}));
}

/** Uploaded files, through the files' port; `max`: how many at most. */
function files(options: FilesOptions = {}): FieldSpec<readonly FileRef[], 'always', false> {
  const { max, ...rest } = options;

  return as(spec('files', rest, { ...several(options), ...(max === undefined ? {} : { maxItems: max }) }));
}

type BelongsToSpec<R extends boolean, M extends boolean> = M extends true
  ? FieldSpec<readonly string[], 'always', false>
  : Spec<string, R>;

/** Another record, by its id (with `multiple`, several); `onDelete`: what a deleted other record does here. */
function belongsTo<const R extends boolean = false, const M extends boolean = false>(
  target: EntityThunk,
  options?: BelongsToOptions & RequiredOption<R> & { multiple?: M },
): BelongsToSpec<R, M> {
  const multiple = options?.multiple === true;

  return as(
    spec('belongsTo', { onDelete: 'restrict', ...options }, { target, ...(multiple ? several(options) : {}) }),
  );
}

/** The number of records of another entity whose field `via` points here: the backend's, read only. */
function count(target: EntityThunk, via: string): FieldSpec<number, 'always', true> {
  return as(spec('count', {}, { target, via, presence: 'always', computed: true, readOnly: true }));
}

/** A value the backend computes, of any field type: read only. */
function computed<V, P extends FieldPresence>(field: FieldSpec<V, P, false>): FieldSpec<V, P, true> {
  return as(Object.freeze({ ...field, computed: true, readOnly: true }));
}

// Its own fields in place of any (`FieldMap`), not besides: else every name would be one of theirs.
type SpecWithFields<K extends 'group' | 'list', V, G extends FieldMap> =
  & Omit<FieldSpec<V, 'always', false>, 'kind' | 'fields'>
  & { readonly kind: K; readonly fields: G };

type GroupValue<G extends FieldMap, R> = R extends true ? ValuesOf<G> : Partial<ValuesOf<G>>;

/**
 * Fields under a heading of their own (an address): always an object. All or nothing: its fields' `required` counts
 * only once one of them is filled, unless the group is `required`.
 */
function group<const G extends FieldMap, const R extends boolean = false>(
  map: G,
  options?: GroupOptions & RequiredOption<R>,
): SpecWithFields<'group', GroupValue<G, R>, G> {
  return as(spec('group', {}, { fields: map, presence: 'always', requiredGroup: options?.required === true }));
}

/** A list of items, each with the fields (`lines`): parts of the record, saved with it. */
function list<const G extends FieldMap>(
  map: G,
  options: ListOptions = {},
): SpecWithFields<'list', readonly ValuesOf<G>[], G> {
  return as(
    spec('list', {}, {
      fields: map,
      presence: 'always',
      display: options.display ?? 'table',
      ...(options.min === undefined ? {} : { minItems: options.min }),
      ...(options.max === undefined ? {} : { maxItems: options.max }),
    }),
  );
}

type AskedFor<S extends AnyFieldSpec> = S extends { readonly presence: 'required' }
  ? FieldSpec<ValueOf<S>, 'optional', S['computed']>
  : S;

/**
 * A field that is only asked for while a condition on the other values holds. Else it is not in the form, has no value
 * and shows nowhere; its `required` counts only while it is asked for. A condition reads the fields before its own.
 *
 * ```ts
 * reason: onlyIf((values) => values['status'] === 'cancelled', longText({ required: true }))
 * ```
 */
function onlyIf<S extends AnyFieldSpec>(condition: OnlyIfCondition, field: S): AskedFor<S> {
  return as(Object.freeze({ ...field, onlyIf: condition }));
}
