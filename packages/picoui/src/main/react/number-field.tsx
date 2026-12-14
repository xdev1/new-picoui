import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { NumberFieldElement } from '../index.js';
import type { NumberFieldProps } from './api/index.js';
import { bindingCommonProps, withBinding } from './bind.js';
import { setChanged, useUiElement } from './use-ui-element.js';

export { NumberField };

// The props that become properties of the element, with the value for "not set". `defaultValue` before `value`: the
// default sets the value of a field the user has not changed yet.
const PROPERTY_DEFAULTS = constant(
  {
    name: '',
    label: '',
    description: '',
    error: '',
    placeholder: '',
    defaultValue: null,
    required: false,
    disabled: false,
    readOnly: false,
    min: -Infinity,
    max: Infinity,
    step: null,
  } as const satisfies Partial<Record<keyof NumberFieldElement, unknown>>,
);

const tagOf = createRegistry('number-field', () => class extends NumberFieldElement {});

/**
 * The React component of the number field (`NumberFieldElement`), with the adapter and the theme of the nearest `AppRoot`. Its
 * element class is registered on the first render on the client, under a tag of its own (`internal-number-field-1`, …); on
 * the server it renders nothing.
 */
function NumberField(given: NumberFieldProps): ReactNode {
  const bind = given.bind;

  const props = withBinding(
    given,
    bind && { ...bindingCommonProps(bind), value: bind.value, onChange: bind.onChange, min: bind.min, max: bind.max },
  );

  const { value, onChange, onBlur } = props;

  const render = useUiElement<NumberFieldElement>(tagOf, props, {
    properties: PROPERTY_DEFAULTS,
    // Controlled only with a value.
    sync: (element) => {
      if (value !== undefined) {
        setChanged(element, 'value', value);
      }
    },
    events: { input: (element) => onChange?.(element.value), focusout: () => onBlur?.() },
  });

  return render();
}
