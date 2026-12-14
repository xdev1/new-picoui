import type { ReactNode } from 'react';
import { createElement, useLayoutEffect, useState } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type { MenuEntry } from '../index.js';
import { MenuButtonElement } from '../index.js';
import type { MenuButtonProps } from './api/index.js';
import { useProvidedConfig } from './app-root.js';
import { assignRef } from './assign-ref.js';

export { MenuButton };

// The props that become properties of the element, with the value for "not set".
const PROPERTY_DEFAULTS = constant(
  {
    variant: 'secondary',
    size: 'medium',
    placement: 'bottom-start',
    disabled: false,
  } as const satisfies Partial<Record<keyof MenuButtonElement, unknown>>,
);

const PROPERTIES = constant(Object.keys(PROPERTY_DEFAULTS) as readonly (keyof typeof PROPERTY_DEFAULTS)[]);

// No items: one array, so an unchanged prop is no change.
const NO_ITEMS = constant<readonly MenuEntry[]>([]);

const tagOf = createRegistry('menu-button', () => class extends MenuButtonElement {});

/**
 * The React component of the menu button (`MenuButtonElement`), with the theme and adapter of the nearest
 * `AppRoot`. Its element class is registered on the first render on the client, under a tag of its own
 * (`internal-menu-button-1`, …); on the server it renders nothing.
 */
function MenuButton(props: MenuButtonProps): ReactNode {
  const { ref, id, className, style, lang, children, items } = props;
  const [element, setElement] = useState<MenuButtonElement | null>(null);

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

    const nextItems = items ?? NO_ITEMS;

    if (element.items !== nextItems) {
      element.items = nextItems;
    }
  });

  useLayoutEffect(() => (element === null ? undefined : assignRef(ref, element)), [element, ref]);

  // The server has no custom elements: nothing to render there.
  if (typeof customElements === 'undefined') {
    return null;
  }

  return createElement(tagOf(), { ref: setElement, id, className, style, lang }, children);
}
