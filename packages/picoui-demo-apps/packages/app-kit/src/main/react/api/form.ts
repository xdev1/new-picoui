import type { ComponentType, FormEvent, ReactNode } from 'react';

import type { DialogWidth, FieldBinding } from 'picoui/react';

import type { AnyEntity } from '../../api/entity.js';
import type { FieldMap, ValueOf, ValuesOf } from '../../api/fields.js';

export type {
  FieldBindingOf,
  FieldsOf,
  FormBindings,
  FormContentProps,
  FormItemSpec,
  FormLayoutSpec,
  FormProps,
  FormSource,
  OpenFormOptions,
  SubmitOutcome,
  UseFormOptions,
  UseFormResult,
};

/** What a form is made of: fields (`fields({ … })`), or an entity's. */
type FormSource = FieldMap | AnyEntity;

/** The fields of a form's source. */
type FieldsOf<S> = S extends AnyEntity ? S['fields'] : S;

/**
 * The binding of a field, as picoui's fields take it (`bind`): a text, a choice, a relation or a date a string (`''`
 * while empty; a date the picker's text), a number `number | null`, a boolean `boolean`, several values an array.
 */
type FieldBindingOf<S> = [NonNullable<ValueOf<S>>] extends [boolean] ? FieldBinding<boolean>
  : [NonNullable<ValueOf<S>>] extends [number] ? FieldBinding<number | null>
  : [NonNullable<ValueOf<S>>] extends [readonly string[]] ? FieldBinding<readonly string[]>
  : [NonNullable<ValueOf<S>>] extends [readonly (infer I)[]] ? FieldBinding<readonly I[]>
  : FieldBinding<string>;

/** The bindings of a form's fields by name, a group's nested: `<TextField bind={field.address.city} />`. */
type FormBindings<F> = {
  readonly [K in keyof F as F[K] extends { readonly computed: false } ? K : never]: F[K] extends
    { readonly kind: 'group'; readonly fields: infer G } ? FormBindings<G>
    : FieldBindingOf<F[K]>;
};

/** The options of `useForm`. */
type UseFormOptions<F> = {
  /** The start values: a record's, or some of them. */
  initial?: Partial<ValuesOf<F>>;
  /** The prefix of the labels' keys (an entity's: its name). */
  labels?: string;
  /** Only these fields (by name), e.g. a module's form. */
  only?: readonly string[];
  /**
   * Called with the checked, typed values when the form is submitted. A `DataError` it throws shows on the fields
   * (`invalid`) or as the form's message; another error as the general one.
   */
  submit?: (values: ValuesOf<F>) => unknown;
};

/** The props of the `<form>` (`<form {...form}>`). */
type FormProps = {
  readonly noValidate: true;
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  readonly ref: (element: HTMLFormElement | null) => void;
};

/** How a submit went: done, or not (invalid, refused; `error`: the form's message). */
type SubmitOutcome = { readonly ok: true } | { readonly ok: false; readonly error?: string };

/** What `useForm` gives. */
type UseFormResult<F> = {
  /** The props of a `<form>` of the app's. */
  readonly form: FormProps;
  /** The fields' bindings; new on every render. */
  readonly field: FormBindings<F>;
  /** The content of a form dialog (`dialogs.form`): picoui's `DialogForm`, bound to the form. */
  readonly DialogForm: ComponentType<{ children?: ReactNode }>;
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

/** A field of a form's layout: its name, or its name and what the app shows for it (`render`, with its binding). */
type FormItemSpec = string | { readonly field: string; render(bind: unknown): ReactNode };

/** A form's fields in their order; an array of several is one row. */
type FormLayoutSpec = readonly (FormItemSpec | readonly FormItemSpec[])[];

/** The props of a form's content of the app's own. */
type FormContentProps<F> = {
  /** The form: its fields' bindings (`form.field.title`), also for the kit's `FormFields`. */
  readonly form: UseFormResult<F>;
  /** The values that are set already and have no field (a new record's parent). */
  readonly fixed: Readonly<Record<string, unknown>>;
};

/** The options of `openForm`: a form in a dialog. */
type OpenFormOptions<F> = Omit<UseFormOptions<F>, 'only'> & {
  title: string;
  subtitle?: string;
  /** The dialog's width: `medium` without it, room for a row of two fields. */
  width?: DialogWidth;
  /** The user may enlarge the dialog to the whole window. */
  maximizable?: boolean;
  /** The fields in their order; an array of several is one row. Without it: every field that is edited. */
  layout?: FormLayoutSpec;
  /** The form's content of the app's own, in place of the fields of `layout`. */
  content?: ComponentType<FormContentProps<F>>;
  /** The text of the confirming button. */
  confirm?: string;
  /** Asks again for another one: the dialog's "Create another". */
  createAnother?: boolean;
  /** Fixed values, not shown (a new record's parent). */
  fixed?: Readonly<Record<string, unknown>>;
};
