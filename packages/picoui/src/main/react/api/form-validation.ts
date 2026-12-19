import type { FormEvent } from 'react';

import type {
  DialogFormResult,
  FormInitialValues,
  FormSubmitResult,
  FormValidationIssue,
  FormValidationResult,
  FormValidationSchema,
  FormValidationSchemaInput,
  FormValidationSchemaOutput,
  FormValidationValue,
} from '../../wrappers/api/index.js';
import type { FieldBinding } from './elements.js';

export type {
  FormInitialValues,
  FormSubmitResult,
  FormValidation,
  FormValidationFields,
  FormValidationIssue,
  FormValidationProps,
  FormValidationResult,
  FormValidationSchema,
  FormValidationSchemaInput,
  FormValidationSchemaOutput,
  FormValidationValue,
  UseFormValidationOptions,
};

/** The options of `useFormValidation`; read on every render. */
type UseFormValidationOptions<S extends FormValidationSchema> = {
  /**
   * The start values, any of them (a record to edit); a value left out is the schema's default,
   * else empty.
   */
  initial?: FormInitialValues<FormValidationSchemaInput<S>>;
  /**
   * Called with the checked values when the form is submitted and valid. It may give back the
   * server's messages (`FormSubmitResult`); while its promise is pending, `submitting` is `true`. A
   * thrown error is the form's error.
   */
  onSubmit?: (values: FormValidationSchemaOutput<S>) => void | FormSubmitResult | Promise<void | FormSubmitResult>;
};

/**
 * The bindings of a form's fields, nested like its schema, for their `bind`: `<TextField
 * bind={field.name} />`. Each with its value, its message, its name (its path, `address.city`) and
 * the schema's rules (`required`, the limits).
 */
type FormValidationFields<T> = {
  readonly [K in keyof T]-?: [NonNullable<T[K]>] extends [readonly unknown[]] ? FieldBinding<FormValidationValue<T[K]>>
    : [NonNullable<T[K]>] extends [Record<string, unknown>] ? FormValidationFields<NonNullable<T[K]>>
    : FieldBinding<FormValidationValue<T[K]>>;
};

/** The props of the `<form>`: `<form {...form.props}>`; the same object on every render. */
type FormValidationProps = {
  readonly noValidate: true;
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  readonly ref: (form: HTMLFormElement | null) => void;
};

/** The form of `useFormValidation`. */
type FormValidation = {
  /** The props of the `<form>`. */
  props: FormValidationProps;
  /** `true` while `onSubmit` runs. */
  submitting: boolean;
  /** Whether the schema finds no issue now, whatever the user did. */
  valid: boolean;
  /**
   * The message for the whole form (the server's, a failed `onSubmit`'s, an issue without a field);
   * `''` for none.
   */
  formError: string;
  /** The start values again, every message hidden. */
  reset: () => void;
  /**
   * Validates and submits like a submit of the `<form>`, for a form of someone else's: a dialog's
   * (`<DialogForm confirm={form.requestSubmit}>`). The same function on every render.
   */
  requestSubmit: () => Promise<DialogFormResult>;
  /**
   * Whether a value differs from its start value; empty values are alike. The same function on
   * every render.
   */
  isDirty: () => boolean;
};
