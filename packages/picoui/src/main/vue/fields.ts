import { constant } from '../components/shared/utils.js';
import {
  AutocompleteFieldElement,
  CheckboxElement,
  CheckboxGroupElement,
  ComboFieldElement,
  DateFieldElement,
  EmailFieldElement,
  FileUploadElement,
  NumberFieldElement,
  PasswordFieldElement,
  RadioGroupElement,
  SelectFieldElement,
  SwitchElement,
  TextareaFieldElement,
  TextFieldElement,
} from '../index.js';
import { fileUploadDefaults } from '../wrappers/file-upload.js';
import type {
  AutocompleteFieldProps,
  CheckboxGroupProps,
  CheckboxProps,
  ComboFieldProps,
  DateFieldProps,
  EmailFieldProps,
  FileUploadProps,
  NumberFieldProps,
  PasswordFieldProps,
  RadioGroupProps,
  SelectFieldProps,
  SwitchProps,
  TextareaFieldProps,
  TextFieldProps,
  UiComponent,
} from './api/index.js';
import type { ModelSettings } from './create-component.js';
import { createComponent, createField } from './create-component.js';

export {
  AutocompleteField,
  Checkbox,
  CheckboxGroup,
  ComboField,
  DateField,
  EmailField,
  FileUpload,
  NumberField,
  PasswordField,
  RadioGroup,
  SelectField,
  Switch,
  TextareaField,
  TextField,
};

const textModel: ModelSettings = { property: 'value', type: String, event: 'input' };
const checkedModel: ModelSettings = { property: 'checked', type: Boolean, event: 'change' };

// One value as a text, several (`multiple`) as a list; the element's are always a list.
const choiceModel: ModelSettings = {
  property: 'values',
  type: [String, Array],
  event: 'change',
  toElement: (model) => (typeof model === 'string' ? (model === '' ? [] : [model]) : model),
  read: (element, _event, { multiple }) => {
    const { values } = element as SelectFieldElement;

    return multiple === true ? [...values] : (values[0] ?? '');
  },
};

const optionsSettings = { defaults: constant({ options: [] }), more: { options: Array } };

/** The Vue component of the text field (`TextFieldElement`). */
const TextField: UiComponent<TextFieldProps, 'start'> = createField('text-field', TextFieldElement, {
  model: textModel,
  slots: ['start'],
});

/** The Vue component of the email field (`EmailFieldElement`): an email input with an envelope. */
const EmailField: UiComponent<EmailFieldProps> = createField('email-field', EmailFieldElement, { model: textModel });

/** The Vue component of the password field (`PasswordFieldElement`): with a button that shows the password. */
const PasswordField: UiComponent<PasswordFieldProps> = createField('password-field', PasswordFieldElement, {
  model: textModel,
});

/** The Vue component of the textarea field (`TextareaFieldElement`): several lines, it grows with its text. */
const TextareaField: UiComponent<TextareaFieldProps> = createField('textarea-field', TextareaFieldElement, {
  model: textModel,
});

/** The Vue component of the number field (`NumberFieldElement`). */
const NumberField: UiComponent<NumberFieldProps> = createField('number-field', NumberFieldElement, {
  model: { property: 'value', type: Number, event: 'input' },
});

/** The Vue component of the date field (`DateFieldElement`). */
const DateField: UiComponent<DateFieldProps> = createField('date-field', DateFieldElement, {
  model: { property: 'value', type: String, event: 'change' },
});

/** The Vue component of the select field (`SelectFieldElement`). */
const SelectField: UiComponent<SelectFieldProps> = createField('select-field', SelectFieldElement, {
  ...optionsSettings,
  model: choiceModel,
});

/** The Vue component of the combo field (`ComboFieldElement`). */
const ComboField: UiComponent<ComboFieldProps> = createField('combo-field', ComboFieldElement, {
  ...optionsSettings,
  model: choiceModel,
});

/** The Vue component of the autocomplete field (`AutocompleteFieldElement`). */
const AutocompleteField: UiComponent<AutocompleteFieldProps> = createField(
  'autocomplete-field',
  AutocompleteFieldElement,
  // Before the values: they get their labels from it.
  { onlyGiven: ['selectedOptions'], more: { selectedOptions: Array }, model: choiceModel },
);

/** The Vue component of the checkbox (`CheckboxElement`). */
const Checkbox: UiComponent<CheckboxProps> = createField('checkbox', CheckboxElement, {
  // No prop of the component: what a script set stays.
  onlyGiven: ['indeterminate'],
  model: checkedModel,
});

/** The Vue component of the switch (`SwitchElement`). */
const Switch: UiComponent<SwitchProps> = createField('switch', SwitchElement, {
  onlyGiven: ['indeterminate'],
  model: checkedModel,
});

/** The Vue component of the checkbox group (`CheckboxGroupElement`). */
const CheckboxGroup: UiComponent<CheckboxGroupProps> = createField('checkbox-group', CheckboxGroupElement, {
  model: {
    property: 'values',
    type: Array,
    event: 'change',
    read: (element) => [...(element as CheckboxGroupElement).values],
  },
});

/** The Vue component of the radio group (`RadioGroupElement`). */
const RadioGroup: UiComponent<RadioGroupProps> = createField('radio-group', RadioGroupElement, {
  model: { property: 'value', type: String, event: 'change' },
});

/** The Vue component of the file upload (`FileUploadElement`). */
const FileUpload: UiComponent<FileUploadProps, 'icon' | 'prompt' | 'limits'> = createComponent(
  'file-upload',
  FileUploadElement,
  {
    defaults: fileUploadDefaults,
    more: {
      upload: Function,
      accept: String,
      maxFiles: Number,
      maxFileSize: Number,
      maxParallel: Number,
      multiple: Boolean,
      manualUpload: Boolean,
      previews: Boolean,
      removeDone: Boolean,
      density: String,
      dropzonePosition: String,
      disabled: Boolean,
      name: String,
      required: Boolean,
      label: String,
      error: String,
    } satisfies Record<keyof typeof fileUploadDefaults, unknown>,
    slots: ['icon', 'prompt', 'limits'],
    events: { change: { values: (event) => [(event.currentTarget as FileUploadElement).items] } },
  },
  true,
);
