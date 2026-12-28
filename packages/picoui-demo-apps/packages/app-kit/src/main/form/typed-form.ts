import type { AnyEntity, FieldMap, ValueOf, ValuesOf } from '../api/index.js';
import type { FormBinding, SubmitOutcome } from './form.js';

export type { FieldBindingOf, FieldsOf, FormBindings, FormParts, FormSettings, FormSource };

// A form's types by its fields, for any stack.

/** What a form is made of: fields (`fields({ … })`), or an entity's. */
type FormSource = FieldMap | AnyEntity;

/** The fields of a form's source. */
type FieldsOf<S> = S extends AnyEntity ? S['fields'] : S;

/**
 * The binding of a field, as picoui's fields take it (`bind`): a text, a choice, a relation or a
 * date a string (`''` while empty; a date the picker's text), a number `number | null`, a boolean
 * `boolean`, several values an array.
 */
type FieldBindingOf<S> = [NonNullable<ValueOf<S>>] extends [boolean] ? FormBinding<boolean>
  : [NonNullable<ValueOf<S>>] extends [number] ? FormBinding<number | null>
  : [NonNullable<ValueOf<S>>] extends [readonly string[]] ? FormBinding<readonly string[]>
  : [NonNullable<ValueOf<S>>] extends [readonly (infer I)[]] ? FormBinding<readonly I[]>
  : FormBinding<string>;

/** The bindings of a form's fields by name, a group's nested: `form.field.address.city`. */
type FormBindings<F> = {
  readonly [K in keyof F as F[K] extends { readonly computed: false } ? K : never]: F[K] extends
    { readonly kind: 'group'; readonly fields: infer G } ? FormBindings<G>
    : FieldBindingOf<F[K]>;
};

/** What a form is made with, besides its source. */
type FormSettings<F> = {
  /** The start values: a record's, or some of them. */
  initial?: Partial<ValuesOf<F>>;
  /** The prefix of the labels' keys (an entity's: its name). */
  labels?: string;
  /** Only these fields (by name), e.g. a module's form. */
  only?: readonly string[];
  /**
   * Called with the checked, typed values when the form is submitted. A `DataError` it throws shows
   * on the fields (`invalid`) or as the form's message; another error as the general one.
   */
  submit?: (values: ValuesOf<F>) => unknown;
};

/** What every stack's form gives. */
type FormParts<F> = {
  /** The fields' bindings; new with each change. */
  readonly field: FormBindings<F>;
  readonly submitting: boolean;
  /** No message, whether shown or not. */
  readonly valid: boolean;
  /** The form's message (the backend's, or a failed submit's), translated. */
  readonly formError: string | undefined;
  reset(): void;
  /** Checks and submits, as a submit of the `<form>` does. */
  requestSubmit(): Promise<SubmitOutcome>;
  /** Whether a value differs from its start value; reads the values of the moment. */
  isDirty(): boolean;
  /** The checked, typed values, or `undefined` while a field is invalid. */
  values(): ValuesOf<F> | undefined;
};
