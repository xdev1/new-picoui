import type { ReactNode } from 'react';
import { createElement, useLayoutEffect, useState } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { ButtonElement } from '../index.js';
import type { ButtonProps } from './api/index.js';
import { useProvidedConfig } from './app-root.js';
import { assignRef } from './assign-ref.js';

export { Button };

// The props that become properties of the element, with the value for "not set".
const PROPERTY_DEFAULTS = constant(
  {
    type: 'submit',
    variant: 'secondary',
    size: 'medium',
    disabled: false,
  } as const satisfies Partial<Record<keyof ButtonElement, unknown>>,
);

const PROPERTIES = constant(Object.keys(PROPERTY_DEFAULTS) as readonly (keyof typeof PROPERTY_DEFAULTS)[]);

const tagOf = createRegistry('button', () => class extends ButtonElement {});

/**
 * The React component of the button (`ButtonElement`), with the theme of the nearest `AppRoot`. Its
 * element class is registered on the first render on the client, under a tag of its own (`internal-button-1`, …); on
 * the server it renders nothing.
 */
function Button(props: ButtonProps): ReactNode {
  const { ref, id, className, style, lang, children, onClick } = props;
  const [element, setElement] = useState<ButtonElement | null>(null);

  useProvidedConfig(element);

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
  });

  useLayoutEffect(() => (element === null ? undefined : assignRef(ref, element)), [element, ref]);

  // The server has no custom elements: nothing to render there.
  if (typeof customElements === 'undefined') {
    return null;
  }

  return createElement(tagOf(), { ref: setElement, id, className, style, lang, onClick }, children);
}
