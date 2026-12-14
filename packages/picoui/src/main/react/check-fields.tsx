import type { CSSProperties, ReactNode, Ref } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type { FieldOption } from '../index.js';
import { CheckboxElement, CheckboxGroupElement, RadioGroupElement, SwitchElement } from '../index.js';
import type { CheckboxGroupProps, CheckboxProps, FieldBinding, RadioGroupProps, SwitchProps } from './api/index.js';
import { bindingCommonProps, withBinding } from './bind.js';
import { setChanged, useUiElement } from './use-ui-element.js';

export { Checkbox, CheckboxGroup, RadioGroup, Switch };

// The props the three share that become properties of the element, with the value for "not set".
const PROPERTY_DEFAULTS = constant({
  name: '',
  label: '',
  description: '',
  error: '',
  required: false,
  disabled: false,
});

// No options: one array, so an unchanged prop is no change.
const NO_OPTIONS = constant<readonly FieldOption[]>([]);

type SharedProps<E> = {
  name?: string;
  label?: string;
  description?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  ref?: Ref<E>;
  id?: string;
  className?: string;
  style?: CSSProperties;
  lang?: string;
  onBlur?: () => void;
};

type Kind<E, P, V> = {
  name: string;
  classOf: () => CustomElementConstructor;
  // Sets the kind's own props (the options before the values; the default before the value), only where changed.
  setOwn: (element: E, props: P) => void;
  // What `onChange` gets.
  valueOf: (element: E) => V;
  // The kind's value prop from a binding (`checked`, `values`, `value`).
  bindingValue: (value: V) => Partial<P>;
};

/**
 * The React component of the checkbox (`CheckboxElement`), with the adapter and the theme of the nearest `AppRoot`. Its
 * element class is registered on the first render on the client, under a tag of its own (`internal-checkbox-1`, …); on
 * the server it renders nothing.
 */
const Checkbox: (props: CheckboxProps) => ReactNode = createCheckFieldComponent<
  CheckboxElement,
  CheckboxProps,
  boolean
>(
  {
    name: 'checkbox',
    classOf: () => class extends CheckboxElement {},
    setOwn: (element, props) => {
      setChanged(element, 'value', props.value ?? 'on');
      setChanged(element, 'defaultChecked', props.defaultChecked ?? false);

      if (props.checked !== undefined) {
        setChanged(element, 'checked', props.checked);
      }
    },
    valueOf: (element) => element.checked,
    bindingValue: (checked) => ({ checked }),
  },
);

/**
 * The React component of the switch (`SwitchElement`): the checkbox's props (`checked`: on). Registered like the
 * checkbox's (`internal-switch-1`, …).
 */
const Switch: (props: SwitchProps) => ReactNode = createCheckFieldComponent<SwitchElement, SwitchProps, boolean>({
  name: 'switch',
  classOf: () => class extends SwitchElement {},
  setOwn: (element, props) => {
    setChanged(element, 'value', props.value ?? 'on');
    setChanged(element, 'defaultChecked', props.defaultChecked ?? false);

    if (props.checked !== undefined) {
      setChanged(element, 'checked', props.checked);
    }
  },
  valueOf: (element) => element.checked,
  bindingValue: (checked) => ({ checked }),
});

/** The React component of the checkbox group (`CheckboxGroupElement`), like `Checkbox`. */
const CheckboxGroup: (props: CheckboxGroupProps) => ReactNode = createCheckFieldComponent<
  CheckboxGroupElement,
  CheckboxGroupProps,
  readonly string[]
>({
  name: 'checkbox-group',
  classOf: () => class extends CheckboxGroupElement {},
  setOwn: (element, props) => {
    setChanged(element, 'options', props.options ?? NO_OPTIONS);
    setChanged(element, 'orientation', props.orientation ?? 'vertical');

    if (props.values !== undefined && !sameStrings(element.values, props.values)) {
      element.values = props.values;
    }
  },
  valueOf: (element) => element.values,
  bindingValue: (values) => ({ values }),
});

/** The React component of the radio group (`RadioGroupElement`), like `Checkbox`. */
const RadioGroup: (props: RadioGroupProps) => ReactNode = createCheckFieldComponent<
  RadioGroupElement,
  RadioGroupProps,
  string
>({
  name: 'radio-group',
  classOf: () => class extends RadioGroupElement {},
  setOwn: (element, props) => {
    setChanged(element, 'options', props.options ?? NO_OPTIONS);
    setChanged(element, 'orientation', props.orientation ?? 'vertical');
    setChanged(element, 'appearance', props.appearance ?? 'radios');

    if (props.value !== undefined) {
      setChanged(element, 'value', props.value);
    }
  },
  valueOf: (element) => element.value,
  bindingValue: (value) => ({ value }),
});

// What the three components share: the registry, the common props, the events, the ref.
function createCheckFieldComponent<
  E extends HTMLElement & Record<keyof typeof PROPERTY_DEFAULTS, unknown>,
  P extends SharedProps<E> & { onChange?: (value: V) => void; bind?: FieldBinding<V> },
  V,
>(kind: Kind<E, P, V>): (props: P) => ReactNode {
  const tagOf = createRegistry(kind.name, kind.classOf);

  function CheckField(given: P): ReactNode {
    const bind = given.bind;

    const props = withBinding(
      given,
      bind
        && ({ ...bindingCommonProps(bind), ...kind.bindingValue(bind.value), onChange: bind.onChange } as Partial<P>),
    );

    const { onChange, onBlur } = props;

    const render = useUiElement<E>(tagOf, props, {
      properties: PROPERTY_DEFAULTS,
      sync: (element) => kind.setOwn(element, props),
      events: { change: (element) => onChange?.(kind.valueOf(element)), focusout: () => onBlur?.() },
    });

    return render();
  }

  return CheckField;
}

function sameStrings(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((each, index) => each === b[index]);
}
