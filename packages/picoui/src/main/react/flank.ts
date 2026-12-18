import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { FlankElement } from '../index.js';
import type { FlankProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Flank };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  { gap: 'medium', align: 'start', side: 'start', flankWidth: '', contentMinWidth: '50%' } as const satisfies Partial<
    Record<keyof FlankElement, unknown>
  >,
);

const tagOf = createRegistry('flank', () => class extends FlankElement {});

/**
 * The React component of the flank (`FlankElement`): two children side by side, one keeping its own width, the other growing into the rest. Its element class is registered on the first render on
 * the client, under a tag of its own (`internal-flank-1`, …); on the server it renders only its children.
 */
function Flank(props: FlankProps): ReactNode {
  const render = useUiElement<FlankElement>(tagOf, props, {
    properties: propertyDefaults,
    // The server has no custom elements: the children without their layout.
    server: props.children,
  });

  return render(props.children);
}
