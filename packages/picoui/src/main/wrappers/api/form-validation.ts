export type {
  FormInitialValues,
  FormSubmitResult,
  FormValidationIssue,
  FormValidationResult,
  FormValidationSchema,
  FormValidationSchemaInput,
  FormValidationSchemaOutput,
  FormValidationValue,
};

/**
 * A schema of a form: Standard Schema (`validate`) with its JSON Schema extension (`jsonSchema`), as Zod (4.2 and
 * later, not `zod/mini`) and ArkType (2.2 and later) give it, and Valibot's `toStandardJsonSchema(schema)`. The types
 * of `@standard-schema/spec`, copied: no dependency.
 */
type FormValidationSchema<Input = unknown, Output = Input> = {
  readonly '~standard': {
    readonly version: 1;
    readonly vendor: string;
    readonly types?: { readonly input: Input; readonly output: Output } | undefined;
    readonly validate: (value: unknown) => FormValidationResult<Output> | Promise<FormValidationResult<Output>>;
    readonly jsonSchema: {
      readonly input: (options: { readonly target: string }) => Record<string, unknown>;
    };
  };
};

/** What a schema's `validate` gives: the checked value, or its issues. */
type FormValidationResult<Output> =
  | { readonly value: Output; readonly issues?: undefined }
  | { readonly issues: readonly FormValidationIssue[] };

/** A problem a schema found: its message, and where (none: the whole form's). */
type FormValidationIssue = {
  readonly message: string;
  readonly path?: readonly (PropertyKey | { readonly key: PropertyKey })[] | undefined;
};

/** The values a schema checks. */
type FormValidationSchemaInput<S extends FormValidationSchema> = NonNullable<S['~standard']['types']>['input'];

/** The values a schema gives when they are valid. */
type FormValidationSchemaOutput<S extends FormValidationSchema> = NonNullable<S['~standard']['types']>['output'];

/**
 * The value of a field for a value of the schema, as the fields take it: a string (`''` while empty), a number
 * `number | null`, a boolean, a list a readonly array; nested like the schema.
 */
type FormValidationValue<V> = [NonNullable<V>] extends [string] ? string
  : [NonNullable<V>] extends [number] ? number | null
  : [NonNullable<V>] extends [boolean] ? boolean
  : [NonNullable<V>] extends [readonly (infer E)[]] ? readonly E[]
  : [NonNullable<V>] extends [Record<string, unknown>]
    ? { [K in keyof NonNullable<V>]-?: FormValidationValue<NonNullable<V>[K]> }
  : V;

/** The start values of a form, any of them: a value left out is the schema's default, else empty. */
type FormInitialValues<V> = [NonNullable<V>] extends [readonly unknown[]] ? FormValidationValue<V>
  : [NonNullable<V>] extends [Record<string, unknown>]
    ? { [K in keyof NonNullable<V>]?: FormInitialValues<NonNullable<V>[K]> }
  : FormValidationValue<V>;

/** What a submit may give back: the server's messages, per field (by its path, `address.city`) and for the whole form. */
type FormSubmitResult = {
  fieldErrors?: Readonly<Record<string, string>>;
  formError?: string;
};
