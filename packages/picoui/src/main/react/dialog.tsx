import type { ReactNode } from 'react';
import { createElement, useRef } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { DialogElement } from '../index.js';
import type { DialogProps } from './api/index.js';
import { rowSlot } from './row-slot.js';
import { useUiElement } from './use-ui-element.js';

export { Dialog };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  {
    heading: '',
    subheading: '',
    surface: 'dialog',
    width: 'default',
    maximizable: false,
    closedBy: 'closerequest',
  } as const satisfies Partial<Record<keyof DialogElement, unknown>>,
);

const tagOf = createRegistry('dialog', () => class extends DialogElement {});

/**
 * The React component of the dialog (`DialogElement`): a modal dialog of the app's own content, with the theme and
 * the texts of the nearest `AppRoot`. Its element class is registered on the first render on the client, under a
 * tag of its own (`internal-dialog-1`, …); on the server it renders nothing.
 */
function Dialog(props: DialogProps): ReactNode {
  const { open, maximized, icon, actions, footer, children, onToggle, onCancel, ...others } = props;
  // The `maximized` the element got last: set again only when the prop changes, so the user's own choice stays.
  const appliedMaximized = useRef<boolean | undefined>(undefined);

  const render = useUiElement<DialogElement>(tagOf, others, {
    properties: propertyDefaults,
    sync: (element) => {
      // Controlled only when given: else the element keeps what the user did.
      if (open !== undefined && element.open !== open) {
        element.open = open;
      }

      if (maximized !== appliedMaximized.current) {
        appliedMaximized.current = maximized;
        element.maximized = maximized ?? false;
      }
    },
    events: {
      toggle: (element) => onToggle?.(element.open),
      cancel: (_element, event) => onCancel?.(event),
    },
  });

  return render(
    icon === undefined ? null : createElement('span', { slot: 'icon', key: 'icon' }, icon),
    rowSlot('actions', actions),
    rowSlot('footer', footer),
    children,
  );
}
