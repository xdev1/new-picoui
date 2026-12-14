import type { ReactNode } from 'react';
import { createElement, useEffect, useLayoutEffect, useRef, useState } from 'react';

import type { ChoiceFieldBase } from '../components/shared/choice-field-base.js';
import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type { FieldOption } from '../index.js';
import { AutocompleteFieldElement, ComboFieldElement, SelectFieldElement } from '../index.js';
import type {
  AutocompleteFieldProps,
  ChoiceFieldProps,
  ComboFieldProps,
  FieldBinding,
  SelectFieldProps,
} from './api/index.js';
import { useProvidedConfig } from './app-root.js';
import { assignRef } from './assign-ref.js';
import { bindingCommonProps, withBinding } from './bind.js';

export { AutocompleteField, ComboField, SelectField };

// The props the three share that become properties of the element, with the value for "not set".
const PROPERTY_DEFAULTS = constant({
  name: '',
  label: '',
  description: '',
  error: '',
  placeholder: '',
  required: false,
  disabled: false,
  multiple: false,
  maxChips: Infinity,
});

const PROPERTIES = constant(Object.keys(PROPERTY_DEFAULTS) as readonly (keyof typeof PROPERTY_DEFAULTS)[]);

/**
 * The React component of the select field (`SelectFieldElement`), with the adapter and the theme of the nearest `AppRoot`. Its
 * element class is registered on the first render on the client, under a tag of its own (`internal-select-field-1`, …); on
 * the server it renders nothing.
 */
const SelectField: (props: SelectFieldProps) => ReactNode = createChoiceFieldComponent<
  SelectFieldElement,
  SelectFieldProps
>('select-field', () => class extends SelectFieldElement {}, (element, props) => {
  setChanged(element, 'options', props.options);
  setChanged(element, 'variant', props.variant ?? 'default');
});

/** The React component of the combo field (`ComboFieldElement`), like `SelectField`. */
const ComboField: (props: ComboFieldProps) => ReactNode = createChoiceFieldComponent<
  ComboFieldElement,
  ComboFieldProps
>('combo-field', () => class extends ComboFieldElement {}, (element, props) => {
  setChanged(element, 'options', props.options);
});

/** The React component of the autocomplete field (`AutocompleteFieldElement`), like `SelectField`. */
const AutocompleteField: (props: AutocompleteFieldProps) => ReactNode = createChoiceFieldComponent<
  AutocompleteFieldElement,
  AutocompleteFieldProps
>(
  'autocomplete-field',
  () => class extends AutocompleteFieldElement {},
  (element, props) => {
    setChanged(element, 'load', props.load);
    setChanged(element, 'minQueryLength', props.minQueryLength ?? 1);

    if (props.selectedOptions !== undefined && !sameValues(element.selectedOptions, props.selectedOptions)) {
      element.selectedOptions = props.selectedOptions;
    }
  },
);

// What the three components share: the registry, the common props, the values, the events, the ref. `setOwn` sets
// the props of the kind.
function createChoiceFieldComponent<E extends ChoiceFieldBase, P extends ChoiceFieldProps<E>>(
  name: string,
  classOf: () => CustomElementConstructor,
  setOwn: (element: E, props: P) => void,
): (props: P) => ReactNode {
  const tagOf = createRegistry(name, classOf);

  function ChoiceField(given: P): ReactNode {
    if (given.bind !== undefined && isStrings(given.bind.value) !== (given.multiple === true)) {
      throw new Error(
        `${name}: \`multiple\` must match the binding's value: set for an array of values, not for one value.`,
      );
    }

    const props = withBinding(given, given.bind && choiceBindingProps<P>(given.bind));

    const { ref, id, className, style, lang, onChange, onBlur } = props;
    const [element, setElement] = useState<E | null>(null);

    useProvidedConfig(element);
    const handlers = useRef({ onChange, onBlur });

    useLayoutEffect(() => {
      handlers.current = { onChange, onBlur };
    });

    // Only the properties that changed; the kind's first (the options before the values that need their labels).
    useLayoutEffect(() => {
      if (element === null) {
        return;
      }

      setOwn(element, props);

      for (const property of PROPERTIES) {
        const next = props[property] ?? PROPERTY_DEFAULTS[property];

        if (element[property] !== next) {
          Reflect.set(element, property, next);
        }
      }

      const values = props.values ?? (props.value === undefined ? undefined : props.value === '' ? [] : [props.value]);

      if (values !== undefined && !sameStrings(element.values, values)) {
        element.values = values;
      }
    });

    useEffect(() => {
      if (element === null) {
        return;
      }

      const change = () => handlers.current.onChange?.(element.values);
      const blur = () => handlers.current.onBlur?.();

      element.addEventListener('change', change);
      element.addEventListener('focusout', blur);

      return () => {
        element.removeEventListener('change', change);
        element.removeEventListener('focusout', blur);
      };
    }, [element]);

    useLayoutEffect(() => (element === null ? undefined : assignRef(ref, element)), [element, ref]);

    // The server has no custom elements: nothing to render there.
    if (typeof customElements === 'undefined') {
      return null;
    }

    return createElement(tagOf(), { ref: setElement, id, className, style, lang });
  }

  return ChoiceField;
}

function setChanged<E extends object, K extends keyof E>(element: E, property: K, value: E[K]): void {
  if (element[property] !== value) {
    element[property] = value;
  }
}

function sameStrings(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((each, index) => each === b[index]);
}

function sameValues(a: readonly FieldOption[], b: readonly FieldOption[]): boolean {
  return a.length === b.length
    && a.every((each, index) => each.value === b[index]!.value && each.label === b[index]!.label);
}

// One value (`value`, `onChange` with the first) or several (`values`), by the binding's value.
function choiceBindingProps<P extends ChoiceFieldProps<HTMLElement>>(
  bind: FieldBinding<string> | FieldBinding<readonly string[]>,
): Partial<P> {
  const common = bindingCommonProps(bind);

  if (isStrings(bind.value)) {
    const change = bind.onChange as (values: readonly string[]) => void;

    return { ...common, values: bind.value, onChange: change } as Partial<P>;
  }

  const change = bind.onChange as (value: string) => void;

  return { ...common, value: bind.value, onChange: (values: readonly string[]) => change(values[0] ?? '') } as Partial<
    P
  >;
}

const isStrings = (value: string | readonly string[]): value is readonly string[] => Array.isArray(value);
