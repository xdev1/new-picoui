import type { ReactNode } from 'react';
import { createElement } from 'react';

import { constant } from '../components/shared/utils.js';
import {
  AutocompleteFieldElement,
  CheckboxElement,
  CheckboxGroupElement,
  ComboFieldElement,
  DateFieldElement,
  EmailFieldElement,
  NumberFieldElement,
  PasswordFieldElement,
  RadioGroupElement,
  SelectFieldElement,
  SwitchElement,
  TextareaFieldElement,
  TextFieldElement,
} from '../index.js';
import type {
  AutocompleteFieldProps,
  CheckboxGroupProps,
  CheckboxProps,
  ChoiceFieldProps,
  ComboFieldProps,
  DateFieldProps,
  EmailFieldProps,
  NumberFieldProps,
  PasswordFieldProps,
  RadioGroupProps,
  SelectFieldProps,
  SwitchProps,
  TextareaFieldProps,
  TextFieldProps,
} from './api/index.js';
import { createField } from './create-field.js';

export {
  AutocompleteField,
  Checkbox,
  CheckboxGroup,
  ComboField,
  DateField,
  EmailField,
  NumberField,
  PasswordField,
  RadioGroup,
  SelectField,
  Switch,
  TextareaField,
  TextField,
};

// --- The fields of text, the number field, the date field ---

const textDefaults = constant({ defaultValue: '' });

/** The React component of the text field (`TextFieldElement`). */
const TextField: (props: TextFieldProps) => ReactNode = createField<TextFieldElement, TextFieldProps>(
  'text-field',
  TextFieldElement,
  {
    changeEvent: 'input',
    defaults: textDefaults,
    adapt: withAutocomplete,
    // The slot `start`: a wrapper of the app's nodes, so they are one slotted element.
    children: ({ start }) =>
      start === undefined || start === null ? null : createElement('span', { slot: 'start' }, start),
  },
);

/** The React component of the email field (`EmailFieldElement`): an email input with an envelope. */
const EmailField: (props: EmailFieldProps) => ReactNode = createField<EmailFieldElement, EmailFieldProps>(
  'email-field',
  EmailFieldElement,
  { changeEvent: 'input', defaults: textDefaults, adapt: withAutocomplete },
);

/** The React component of the password field (`PasswordFieldElement`): with a button that shows the password. */
const PasswordField: (props: PasswordFieldProps) => ReactNode = createField<PasswordFieldElement, PasswordFieldProps>(
  'password-field',
  PasswordFieldElement,
  { changeEvent: 'input', defaults: textDefaults, adapt: withAutocomplete },
);

/** The React component of the textarea field (`TextareaFieldElement`): several lines, it grows with its text. */
const TextareaField: (props: TextareaFieldProps) => ReactNode = createField<TextareaFieldElement, TextareaFieldProps>(
  'textarea-field',
  TextareaFieldElement,
  { changeEvent: 'input', defaults: textDefaults, adapt: withAutocomplete },
);

/** The React component of the number field (`NumberFieldElement`). */
const NumberField: (props: NumberFieldProps) => ReactNode = createField<NumberFieldElement, NumberFieldProps>(
  'number-field',
  NumberFieldElement,
  { changeEvent: 'input', defaults: { defaultValue: null } },
);

/** The React component of the date field (`DateFieldElement`). */
const DateField: (props: DateFieldProps) => ReactNode = createField<DateFieldElement, DateFieldProps>(
  'date-field',
  DateFieldElement,
  { changeEvent: 'change' },
);

// React's name of the prop is `autoComplete`.
function withAutocomplete<P extends { autoComplete?: string }>(props: P): P {
  return { ...props, autocomplete: props.autoComplete };
}

// --- The choice fields ---

// The options: the prop `options`, set only when given (it replaces the option elements for good), before the
// values, which get their labels from them; else the field's children, `Option`s.
const optionsSettings = constant(
  {
    valueProp: 'values',
    changeEvent: 'change',
    onlyGiven: ['options'],
  } as const,
);

/** The React component of the select field (`SelectFieldElement`). */
const SelectField: (props: SelectFieldProps) => ReactNode = createField<SelectFieldElement, SelectFieldProps>(
  'select-field',
  SelectFieldElement,
  { ...optionsSettings, adapt: withValues, children: ({ children }) => children },
);

/** The React component of the combo field (`ComboFieldElement`). */
const ComboField: (props: ComboFieldProps) => ReactNode = createField<ComboFieldElement, ComboFieldProps>(
  'combo-field',
  ComboFieldElement,
  { ...optionsSettings, adapt: withValues, children: ({ children }) => children },
);

/** The React component of the autocomplete field (`AutocompleteFieldElement`). */
const AutocompleteField: (props: AutocompleteFieldProps) => ReactNode = createField<
  AutocompleteFieldElement,
  AutocompleteFieldProps
>('autocomplete-field', AutocompleteFieldElement, {
  valueProp: 'values',
  changeEvent: 'change',
  // Before the values: they get their labels from it.
  onlyGiven: ['selectedOptions'],
  adapt: withValues,
});

// One value, of the prop `value` or of the binding, as the element's `values`.
function withValues<P extends ChoiceFieldProps<HTMLElement>>(props: P, name: string): P {
  const { bind, value } = props;
  const values = props.values ?? (value === undefined ? undefined : listOf(value));

  if (bind === undefined) {
    return { ...props, values };
  }

  if ((typeof bind.value !== 'string') !== (props.multiple === true)) {
    throw new Error(
      `${name}: \`multiple\` must match the binding's value: set for an array of values, not for one value.`,
    );
  }

  return typeof bind.value === 'string'
    ? {
      ...props,
      values,
      bind: {
        ...bind,
        value: listOf(bind.value),
        onChange: ([first = '']: readonly string[]) => (bind.onChange as (value: string) => void)(first),
      },
    }
    : { ...props, values };
}

function listOf(value: string): readonly string[] {
  return value === '' ? [] : [value];
}

// --- The checkbox, the switch and the groups ---

/** The React component of the checkbox (`CheckboxElement`). */
const Checkbox: (props: CheckboxProps) => ReactNode = createField<CheckboxElement, CheckboxProps>(
  'checkbox',
  CheckboxElement,
  {
    valueProp: 'checked',
    changeEvent: 'change',
    defaults: { defaultChecked: false },
    // No prop of the component: what a script set stays.
    onlyGiven: ['indeterminate'],
  },
);

/** The React component of the switch (`SwitchElement`): the checkbox's props (`checked`: on). */
const Switch: (props: SwitchProps) => ReactNode = createField<SwitchElement, SwitchProps>('switch', SwitchElement, {
  valueProp: 'checked',
  changeEvent: 'change',
  defaults: { defaultChecked: false },
  onlyGiven: ['indeterminate'],
});

/** The React component of the checkbox group (`CheckboxGroupElement`). */
const CheckboxGroup: (props: CheckboxGroupProps) => ReactNode = createField<CheckboxGroupElement, CheckboxGroupProps>(
  'checkbox-group',
  CheckboxGroupElement,
  { valueProp: 'values', changeEvent: 'change' },
);

/** The React component of the radio group (`RadioGroupElement`). */
const RadioGroup: (props: RadioGroupProps) => ReactNode = createField<RadioGroupElement, RadioGroupProps>(
  'radio-group',
  RadioGroupElement,
  { changeEvent: 'change' },
);
