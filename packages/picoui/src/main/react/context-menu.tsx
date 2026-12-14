import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type { MenuEntry } from '../index.js';
import { ContextMenuElement } from '../index.js';
import type { ContextMenuProps } from './api/index.js';
import type { HostProps } from './use-ui-element.js';
import { useUiElement } from './use-ui-element.js';

export { ContextMenu };

// No items: one array, so an unchanged prop is no change.
const NO_ITEMS = constant<readonly MenuEntry[]>([]);

// The props that become properties of the element, with the value for "not set".
const PROPERTY_DEFAULTS = constant(
  { items: NO_ITEMS, disabled: false } as const satisfies Partial<Record<keyof ContextMenuElement, unknown>>,
);

const tagOf = createRegistry('context-menu', () => class extends ContextMenuElement {});

/**
 * The React component of the context menu (`ContextMenuElement`) of its children, with the theme and adapter of the
 * nearest `AppRoot`. Its element class is registered on the first render on the client, under a tag of its
 * own (`internal-context-menu-1`, …); on the server it renders only its children.
 */
function ContextMenu({ ref, items, disabled, children }: ContextMenuProps): ReactNode {
  const render = useUiElement<ContextMenuElement>(tagOf, { ref, items, disabled } as HostProps<ContextMenuElement>, {
    properties: PROPERTY_DEFAULTS,
    // The server has no custom elements: the content without its menu.
    server: children,
  });

  return render(children);
}
