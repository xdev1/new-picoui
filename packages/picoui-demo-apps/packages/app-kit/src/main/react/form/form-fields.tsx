import type { ComponentType, ReactElement, ReactNode } from 'react';
import { Fragment } from 'react';

import type { TextFieldElement } from 'picoui';
import type { TextFieldProps } from 'picoui/react';
import {
  AutocompleteField,
  Checkbox,
  ComboField,
  DateField,
  EmailField,
  FormSection,
  NumberField,
  PasswordField,
  SelectField,
  Stack,
  TextareaField,
  TextField,
} from 'picoui/react';

import type { FormBinding } from '../../form/form.js';
import type { FieldKind, FieldSettings, FormField } from '../../form/form-fields.js';
import { formFieldsOf, selectNameOnFocus } from '../../form/form-fields.js';
import type { FormLayoutSpec, FormProps } from '../api/index.js';
import { useKit } from '../shared/context.js';
import { useKitTexts } from '../texts/use-kit-texts.js';
import { modelOf } from './use-form.js';

export type { FormFieldsProps };
export { FormFields };

type FormFieldsProps = {
  /** What `useForm` gave. */
  form: { readonly form: FormProps };
  /**
   * The fields in their order: their names, or a name with the app's own field (`render`, with its binding); an array
   * of several is one row. Without it: every field of the form.
   */
  layout?: FormLayoutSpec;
};

/**
 * A form's fields as picoui's, each by its type: a text field, a number field, a date field in its mode, a select of
 * a choice's values, an autocomplete of a relation's records, a group's fields in a section of their own.
 */
function FormFields({ form, layout }: FormFieldsProps): ReactElement | null {
  const model = modelOf(form.form);
  const texts = useKitTexts();
  const { data } = useKit();

  return model === undefined ? null : <Stack>{formFieldsOf(model, layout, texts, data).map(fieldView)}</Stack>;
}

// The components of picoui by the kinds of the fields; the kind says which binding and settings there are.
const components = {
  text: TextField,
  fileName: FileNameField,
  longText: TextareaField,
  email: EmailField,
  password: PasswordField,
  number: NumberField,
  boolean: Checkbox,
  choice: SelectField,
  longChoice: ComboField,
  date: DateField,
  relation: AutocompleteField,
} as const satisfies Record<FieldKind, ComponentType<never>>;

function fieldView(field: FormField<ReactNode>): ReactElement {
  switch (field.kind) {
    case 'own':
      return <Fragment key={field.key}>{field.content}</Fragment>;

    case 'row':
      return <div key={field.key} className="app-kit__form-row">{field.fields.map(fieldView)}</div>;

    case 'group':
      return <FormSection key={field.key} heading={field.heading}>{field.fields.map(fieldView)}</FormSection>;

    case 'field': {
      const Field = components[field.field] as unknown as ComponentType<{ bind: FormBinding } & FieldSettings>;

      return <Field key={field.key} bind={field.bind} {...field.settings} />;
    }
  }
}

const selectName = (input: TextFieldElement | null) => (input === null ? undefined : selectNameOnFocus(input));

function FileNameField(props: TextFieldProps) {
  return <TextField ref={selectName} {...props} />;
}
