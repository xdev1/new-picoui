import type { ReactNode } from 'react';
import { createElement, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import type { TextFieldBase } from '../components/shared/text-field-base.js';
import { constant } from '../components/shared/utils.js';
import { EmailFieldElement, PasswordFieldElement, TextareaFieldElement, TextFieldElement } from '../index.js';
import type { EmailFieldProps, PasswordFieldProps, TextareaFieldProps, TextFieldProps } from './api/index.js';
import { useProvidedConfig } from './app-root.js';
import { assignRef } from './assign-ref.js';
import { bindingCommonProps, withBinding } from './bind.js';

export { EmailField, PasswordField, TextareaField, TextField };

// The props every kind has (the text field's own, `clearable` and `start`, are read by its `setOwn` and its children).
type TextKindProps<E extends HTMLElement> = Omit<TextFieldProps<E>, 'clearable' | 'start'> & {
  start?: ReactNode;
};

// The props that become properties of the element, with the value for "not set". `defaultValue` before `value`: the
// default sets the value of a field the user has not changed yet.
const PROPERTY_DEFAULTS = constant(
  {
    name: '',
    label: '',
    description: '',
    error: '',
    placeholder: '',
    defaultValue: '',
    required: false,
    disabled: false,
    readOnly: false,
    minLength: 0,
    maxLength: Infinity,
  } as const satisfies Partial<Record<keyof TextFieldBase, unknown>>,
);

const PROPERTIES = constant(Object.keys(PROPERTY_DEFAULTS) as readonly (keyof typeof PROPERTY_DEFAULTS)[]);

/**
 * The React component of the text field (`TextFieldElement`), with the adapter and the theme of the nearest `AppRoot`. Its
 * element class is registered on the first render on the client, under a tag of its own (`internal-text-field-1`, …); on
 * the server it renders nothing.
 */
const TextField: (props: TextFieldProps) => ReactNode = createTextComponent<TextFieldElement, TextFieldProps>(
  'text-field',
  () => class extends TextFieldElement {},
  (element, props) => {
    const clearable = props.clearable ?? false;

    if (element.clearable !== clearable) {
      element.clearable = clearable;
    }
  },
);

/**
 * The React component of the email field (`EmailFieldElement`): the text field's props, an email input with an
 * envelope. Registered like the text field's (`internal-email-field-1`, …).
 */
const EmailField: (props: EmailFieldProps) => ReactNode = createTextComponent<EmailFieldElement, EmailFieldProps>(
  'email-field',
  () => class extends EmailFieldElement {},
  () => {},
);

/**
 * The React component of the password field (`PasswordFieldElement`): the text field's props, with a button that
 * shows the password. Registered like the text field's (`internal-password-field-1`, …).
 */
const PasswordField: (props: PasswordFieldProps) => ReactNode = createTextComponent<
  PasswordFieldElement,
  PasswordFieldProps
>('password-field', () => class extends PasswordFieldElement {}, () => {});

/**
 * The React component of the textarea field (`TextareaFieldElement`): the text field's props and `rows`, `maxRows`; it
 * grows with its text. Registered like the text field's (`internal-textarea-field-1`, …).
 */
const TextareaField: (props: TextareaFieldProps) => ReactNode = createTextComponent<
  TextareaFieldElement,
  TextareaFieldProps
>('textarea-field', () => class extends TextareaFieldElement {}, (element, props) => {
  const rows = props.rows ?? 2;
  const maxRows = props.maxRows ?? Infinity;

  if (element.rows !== rows) {
    element.rows = rows;
  }

  if (element.maxRows !== maxRows) {
    element.maxRows = maxRows;
  }
});

// A component of one of the fields of text; `setOwn` sets the kind's own props, only where changed.
function createTextComponent<E extends TextFieldBase, P extends TextKindProps<E>>(
  name: string,
  classOf: () => CustomElementConstructor,
  setOwn: (element: E, props: P) => void,
): (props: P) => ReactNode {
  const tagOf = createRegistry(name, classOf);

  return (given) => useTextField(tagOf, given, setOwn);
}

function useTextField<E extends TextFieldBase, P extends TextKindProps<E>>(
  tagOf: () => string,
  given: P,
  setOwn: (element: E, props: P) => void,
): ReactNode {
  const bind = given.bind;

  const props = withBinding<TextKindProps<E>>(
    given,
    bind && {
      ...bindingCommonProps(bind),
      value: bind.value,
      onChange: bind.onChange,
      minLength: bind.minLength,
      maxLength: bind.maxLength,
    },
  );

  const { ref, id, className, style, lang, value, autoComplete, onChange, onBlur } = props;
  const [element, setElement] = useState<E | null>(null);

  useProvidedConfig(element);
  const handlers = useRef({ onChange, onBlur });

  useLayoutEffect(() => {
    handlers.current = { onChange, onBlur };
  });

  // Only the properties that changed.
  useLayoutEffect(() => {
    if (element === null) {
      return;
    }

    for (const property of PROPERTIES) {
      const next = props[property] ?? PROPERTY_DEFAULTS[property];

      if (element[property] !== next) {
        Reflect.set(element, property, next);
      }
    }

    setOwn(element, given);

    if (element.autocomplete !== (autoComplete ?? 'off')) {
      element.autocomplete = autoComplete ?? 'off';
    }

    if (value !== undefined && element.value !== value) {
      element.value = value;
    }
  });

  useEffect(() => {
    if (element === null) {
      return;
    }

    const input = () => handlers.current.onChange?.(element.value);
    const blur = () => handlers.current.onBlur?.();

    element.addEventListener('input', input);
    element.addEventListener('focusout', blur);

    return () => {
      element.removeEventListener('input', input);
      element.removeEventListener('focusout', blur);
    };
  }, [element]);

  useLayoutEffect(() => (element === null ? undefined : assignRef(ref, element)), [element, ref]);

  // The server has no custom elements: nothing to render there.
  if (typeof customElements === 'undefined') {
    return null;
  }

  // The slot `start` (only the text field has it): a wrapper of the app's nodes, so they are one slotted element.
  const start = given.start === undefined || given.start === null
    ? null
    : createElement('span', { slot: 'start' }, given.start);

  return createElement(tagOf(), { ref: setElement, id, className, style, lang }, start);
}
