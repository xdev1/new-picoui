import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { PopoverElement } from '../index.js';
import type { PopoverProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Popover };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  { label: '' } as const satisfies Partial<Record<keyof PopoverElement, unknown>>,
);

const tagOf = createRegistry('popover', () => class extends PopoverElement {});

/**
 * The React component of the popover (`PopoverElement`): its `content` on a surface at its children, the trigger,
 * with the theme of the nearest `AppRoot`. Its element class is registered on the first render on the client, under
 * a tag of its own (`internal-popover-1`, …); on the server it renders only its children.
 */
function Popover(props: PopoverProps): ReactNode {
  const { open, content, children, onToggle, ...others } = props;

  const render = useUiElement<PopoverElement>(tagOf, others, {
    properties: propertyDefaults,
    // Controlled only when given: else the element keeps what the user did.
    sync: (element) => {
      if (open !== undefined && element.open !== open) {
        element.open = open;
      }
    },
    events: { toggle: (element) => onToggle?.(element.open) },
    // The server has no custom elements: the trigger without its popover.
    server: children,
  });

  return render(children, <span slot="content">{content}</span>);
}
