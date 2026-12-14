import type { ReactNode } from 'react';
import { createElement, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { DateFieldElement } from '../index.js';
import type { DateFieldProps } from './api/index.js';
import { useProvidedConfig } from './app-root.js';
import { assignRef } from './assign-ref.js';
import { bindingCommonProps, withBinding } from './bind.js';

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

const PROPERTIES = constant(Object.keys(PROPERTY_DEFAULTS) as readonly (keyof typeof PROPERTY_DEFAULTS)[]);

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

  const { ref, id, className, style, lang, value, onChange, onBlur } = props;
  const [element, setElement] = useState<DateFieldElement | null>(null);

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

    if (value !== undefined && element.value !== value) {
      element.value = value;
    }
  });

  useEffect(() => {
    if (element === null) {
      return;
    }

    const change = () => handlers.current.onChange?.(element.value);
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
