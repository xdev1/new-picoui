import type { ComponentType, ReactElement, ReactNode } from 'react';
import { Fragment } from 'react';

import type { TextFieldElement } from 'picoui';
import type { TextFieldProps } from 'picoui/react';
import {
  AutocompleteField,
  Button,
  Checkbox,
  ComboField,
  DateField,
  EmailField,
  FileUpload,
  FormSection,
  Link,
  NumberField,
  PasswordField,
  SelectField,
  Stack,
  Tab,
  TabPanel,
  Tabs,
  TextareaField,
  TextField,
} from 'picoui/react';

import type { FormBinding, FormModel } from '../../form/form.js';
import type { FieldKind, FieldSettings, FormField } from '../../form/form-fields.js';
import { formFieldsOf, selectNameOnFocus } from '../../form/form-fields.js';
import type { FormLayoutOf } from '../../shared/views.js';
import type { FormLayoutSpec, FormProps } from '../api/index.js';
import { useWatch } from '../data/queries.js';
import { useKit } from '../shared/context.js';
import { Icon } from '../shared/icons.js';
import { useKitTexts } from '../texts/use-kit-texts.js';
import { modelOf } from './use-form.js';

export type { FormFieldsProps };
export { FieldItems, FormFields, fieldView };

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

  return model === undefined ? null : (
    <Stack className="app-kit__form">
      <FieldItems model={model} layout={layout} />
    </Stack>
  );
}

type FieldItemsProps = { model: FormModel; layout: FormLayoutOf<ReactNode> | undefined };

/** The fields alone, for a layout around them; they follow the form. */
function FieldItems({ model, layout }: FieldItemsProps): ReactElement {
  const texts = useKitTexts();
  const { data } = useKit();

  useWatch(model);

  return <>{formFieldsOf(model, layout, texts, data).map(fieldView)}</>;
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

    case 'beside':
      return (
        <div key={field.key} className="app-kit__beside">
          {field.sections.map((section) => <Stack key={section.key}>{fieldView(section)}</Stack>)}
        </div>
      );

    case 'tabs':
      return (
        <Tabs key={field.key}>
          {field.tabs.map(({ key, label }) => <Tab key={key} value={key}>{label}</Tab>)}
          {field.tabs.map(({ key, fields }) => (
            <TabPanel key={key} value={key}>
              <Stack className="app-kit__tab">{fields.map(fieldView)}</Stack>
            </TabPanel>
          ))}
        </Tabs>
      );

    case 'files':
      return <FilesField key={field.key} field={field} />;

    case 'list':
      return <ListField key={field.key} field={field} />;

    case 'field': {
      const Field = components[field.field] as unknown as ComponentType<{ bind: FormBinding } & FieldSettings>;

      return <Field key={field.key} bind={field.bind} {...field.settings} />;
    }
  }
}

type RemoveButtonProps = { label: string; onClick: () => void };

const RemoveButton = ({ label, onClick }: RemoveButtonProps) => (
  <Button type="button" variant="subtle" aria-label={label} onClick={onClick}>
    <Icon name="remove" />
  </Button>
);

type FilesFieldProps = { field: Extract<FormField<ReactNode>, { kind: 'files' }> };

function FilesField({ field }: FilesFieldProps) {
  const { label, required, description, kept, settings, round, onChange } = field;

  return (
    <div className="app-kit__form-files">
      <span className="app-kit__form-files-label" aria-hidden>{label}{required && ' *'}</span>
      <div className="app-kit__form-files-body">
        {description !== undefined && <span className="app-kit__form-files-help">{description}</span>}
        {kept.length > 0 && (
          <ul className="app-kit__form-files-kept">
            {kept.map(({ id, name, href, removeLabel, remove }) => (
              <li key={id}>
                {href === undefined
                  ? <span>{name}</span>
                  : <Link href={href} target="_blank" rel="noreferrer">{name}</Link>}
                <RemoveButton label={removeLabel} onClick={remove} />
              </li>
            ))}
          </ul>
        )}
        <FileUpload key={round} aria-label={label} previews {...settings} onChange={onChange} />
      </div>
    </div>
  );
}

type ListFieldProps = { field: Extract<FormField<ReactNode>, { kind: 'list' }> };

function ListField({ field }: ListFieldProps) {
  const { heading, items, line, error, name, addLabel, full, add } = field;

  return (
    <FormSection
      heading={heading}
      actions={
        <Button type="button" size="small" variant="subtle" name={name} disabled={full} onClick={add}>
          <Icon name="add" />
          {addLabel}
        </Button>
      }
    >
      <div className="app-kit__form-items">
        {items.map(({ key, form, removeLabel, remove }) => (
          <div key={key} className="app-kit__form-item" data-line={line || undefined}>
            <div className="app-kit__form-item-fields">
              <FieldItems model={form} layout={undefined} />
            </div>
            <RemoveButton label={removeLabel} onClick={remove} />
          </div>
        ))}
        {error !== '' && <span role="alert" className="app-kit__form-message">{error}</span>}
      </div>
    </FormSection>
  );
}

const selectName = (input: TextFieldElement | null) => (input === null ? undefined : selectNameOnFocus(input));

function FileNameField(props: TextFieldProps) {
  return <TextField ref={selectName} {...props} />;
}
