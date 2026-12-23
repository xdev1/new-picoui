import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type { MenuEntry } from '../index.js';
import { MenuButtonElement } from '../index.js';
import type { MenuButtonProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { MenuButton };

// No items: one array, so an unchanged prop is no change.
const noItems = constant<readonly MenuEntry[]>([]);

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  {
    variant: 'secondary',
    danger: false,
    size: 'medium',
    placement: 'bottom-start',
    disabled: false,
    chevronless: false,
    items: noItems,
  } as const satisfies Partial<Record<keyof MenuButtonElement, unknown>>,
);

const tagOf = createRegistry('menu-button', () => class extends MenuButtonElement {});

/**
 * The React component of the menu button (`MenuButtonElement`), with the theme and adapter of the nearest
 * `AppRoot`. Its element class is registered on the first render on the client, under a tag of its own
 * (`internal-menu-button-1`, …); on the server it renders nothing.
 */
function MenuButton(props: MenuButtonProps): ReactNode {
  const render = useUiElement<MenuButtonElement>(tagOf, props, { properties: propertyDefaults });

  return render(props.children);
}
