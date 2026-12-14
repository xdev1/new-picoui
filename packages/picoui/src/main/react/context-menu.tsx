import type { ReactNode } from 'react';
import { createElement, useLayoutEffect, useState } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type { MenuEntry } from '../index.js';
import { ContextMenuElement } from '../index.js';
import type { ContextMenuProps } from './api/index.js';
import { useProvidedConfig } from './app-root.js';
import { assignRef } from './assign-ref.js';

export { ContextMenu };

// No items: one array, so an unchanged prop is no change.
const NO_ITEMS = constant<readonly MenuEntry[]>([]);

const tagOf = createRegistry('context-menu', () => class extends ContextMenuElement {});

/**
 * The React component of the context menu (`ContextMenuElement`) of its children, with the theme and adapter of the
 * nearest `AppRoot`. Its element class is registered on the first render on the client, under a tag of its
 * own (`internal-context-menu-1`, …); on the server it renders only its children.
 */
function ContextMenu({ ref, items, disabled, children }: ContextMenuProps): ReactNode {
  const [element, setElement] = useState<ContextMenuElement | null>(null);

  useProvidedConfig(element);

  useLayoutEffect(() => {
    if (element === null) {
      return;
    }

    const nextItems = items ?? NO_ITEMS;

    if (element.items !== nextItems) {
      element.items = nextItems;
    }

    if (element.disabled !== (disabled ?? false)) {
      element.disabled = disabled ?? false;
    }
  });

  useLayoutEffect(() => (element === null ? undefined : assignRef(ref, element)), [element, ref]);

  // The server has no custom elements: the content without its menu.
  if (typeof customElements === 'undefined') {
    return children;
  }

  return createElement(tagOf(), { ref: setElement }, children);
}
