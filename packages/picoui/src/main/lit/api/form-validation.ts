import type { DirectiveResult } from 'lit/directive.js';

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

export type {
  DialogFormResult,
  FieldBinding,
  FormControllerField,
  FormControllerOptions,
  FormInitialValues,
  FormSubmitResult,
  FormValidationFields,
  FormValidationIssue,
  FormValidationResult,
  FormValidationSchema,
  FormValidationSchemaInput,
  FormValidationSchemaOutput,
  FormValidationValue,
};

/**
 * A field of the app's form engine, for `bind()`: the value and its change, the blur, the error and
 * the schema's constraints. What it leaves out is the template's.
 */
type FieldBinding<V> = {
  readonly value: V;
  readonly onChange: (value: V) => void;
  readonly onBlur?: () => void;
  /** The name in the form's data. */
  readonly name?: string;
  /** The field's label (e.g. translated by the form engine). */
  readonly label?: string;
  /**
   * The form's message for the field, shown at once (the element's `error`); `''` or none: no
   * error.
   */
  readonly error?: string;
  readonly required?: boolean;
  /** A number field's limits. */
  readonly min?: number;
  readonly max?: number;
  /** A text field's limits. */
  readonly minLength?: number;
  readonly maxLength?: number;
};

/**
 * A field of a `FormController`: put on its element
 * (`` html`<ui-text-field ${form.field.name}></ui-text-field>` ``), and to read: its value now, its
 * message, its name (its path, `address.city`) and the schema's rules (`required`, the limits).
 */
type FormControllerField<V> = FieldBinding<V> & DirectiveResult;

/** The options of a `FormController`. */
type FormControllerOptions<S extends FormValidationSchema> = {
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

/** The fields of a `FormController`, nested like its schema. */
type FormValidationFields<T> = {
  readonly [K in keyof T]-?: [NonNullable<T[K]>] extends [readonly unknown[]]
    ? FormControllerField<FormValidationValue<T[K]>>
    : [NonNullable<T[K]>] extends [Record<string, unknown>] ? FormValidationFields<NonNullable<T[K]>>
    : FormControllerField<FormValidationValue<T[K]>>;
};
