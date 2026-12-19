import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { TooltipElement } from '../index.js';
import type { TooltipProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Tooltip };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  { text: '' } as const satisfies Partial<Record<keyof TooltipElement, unknown>>,
);

const tagOf = createRegistry('tooltip', () => class extends TooltipElement {});

/**
 * The React component of the tooltip (`TooltipElement`) of its children, the trigger, with the theme of the nearest
 * `AppRoot`. Its element class is registered on the first render on the client, under a tag of its own
 * (`internal-tooltip-1`, …); on the server it renders only its children.
 */
function Tooltip(props: TooltipProps): ReactNode {
  const render = useUiElement<TooltipElement>(tagOf, props, {
    properties: propertyDefaults,
    // The server has no custom elements: the trigger without its tooltip.
    server: props.children,
  });

  return render(props.children);
}
