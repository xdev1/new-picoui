import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type { QuickSearchItem, QuickSearchSelectDetail } from '../index.js';
import { QuickSearchElement } from '../index.js';
import type { QuickSearchProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { QuickSearch };

// None: one array each, so an unchanged prop is no change.
const noItems = constant<readonly QuickSearchItem[]>([]);
const noRecent = constant<readonly string[]>([]);

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  {
    items: noItems,
    load: null,
    recent: noRecent,
    shortcut: 'Mod+K',
    placeholder: '',
    label: '',
    anchor: null,
    appearance: 'default',
  } as const satisfies Partial<Record<keyof QuickSearchElement, unknown>>,
);

const tagOf = createRegistry('quick-search', () => class extends QuickSearchElement {});

/**
 * The React component of the quick search (`QuickSearchElement`): a dialog with a field and the entries that fit
 * the typed text, opened by a key (`shortcut`) or by `open`. With `onSelect` the app's router navigates (the
 * element's `select` is canceled). Its element class is registered on the first render on the client, under a tag
 * of its own (`internal-quick-search-1`, …); on the server it renders nothing.
 */
function QuickSearch(props: QuickSearchProps): ReactNode {
  const { open, onSelect, onToggle, ...others } = props;

  const render = useUiElement<QuickSearchElement>(tagOf, others, {
    properties: propertyDefaults,
    // Controlled only when given: else the element keeps what the user did.
    sync: (element) => {
      if (open !== undefined && element.open !== open) {
        element.open = open;
      }
    },
    events: {
      select: (_element, event) => {
        if (onSelect !== undefined) {
          const { id, href } = (event as CustomEvent<QuickSearchSelectDetail>).detail;

          event.preventDefault();
          onSelect(id, href);
        }
      },
      toggle: (element) => onToggle?.(element.open),
    },
  });

  return render();
}
