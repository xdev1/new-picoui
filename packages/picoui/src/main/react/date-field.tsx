import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { DateFieldElement } from '../index.js';
import type { DateFieldProps } from './api/index.js';
import { bindingCommonProps, withBinding } from './bind.js';
import { setChanged, useUiElement } from './use-ui-element.js';

export { DateField };

// The props that become properties of the element, with the value for "not set". The mode before the value: the value
// is read in the mode.
const PROPERTY_DEFAULTS = constant(
  {
    name: '',
    label: '',
    description: '',
    error: '',
    placeholder: '',
    required: false,
    disabled: false,
    selectionMode: 'date',
    minDate: '',
    maxDate: '',
    maxSheetCount: 1,
  } as const satisfies Partial<Record<keyof DateFieldElement, unknown>>,
);

const tagOf = createRegistry('date-field', () => class extends DateFieldElement {});

/**
 * The React component of the date field (`DateFieldElement`), with the adapter and the theme of the nearest `AppRoot`. Its
 * element class is registered on the first render on the client, under a tag of its own (`internal-date-field-1`, …); on
 * the server it renders nothing.
 */
function DateField(given: DateFieldProps): ReactNode {
  const bind = given.bind;
  const props = withBinding(
    given,
    bind && { ...bindingCommonProps(bind), value: bind.value, onChange: bind.onChange },
  );

  const { value, onChange, onBlur } = props;

  const render = useUiElement<DateFieldElement>(tagOf, props, {
    properties: PROPERTY_DEFAULTS,
    // Controlled only with a value.
    sync: (element) => {
      if (value !== undefined) {
        setChanged(element, 'value', value);
      }
    },
    events: { change: (element) => onChange?.(element.value), focusout: () => onBlur?.() },
  });

  return render();
}
