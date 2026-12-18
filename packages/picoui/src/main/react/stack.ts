import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { StackElement } from '../index.js';
import type { StackProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Stack };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  { gap: 'medium', align: 'stretch' } as const satisfies Partial<Record<keyof StackElement, unknown>>,
);

const tagOf = createRegistry('stack', () => class extends StackElement {});

/**
 * The React component of the stack (`StackElement`): its children one below the other, with an even gap. Its element class is registered on the first render on
 * the client, under a tag of its own (`internal-stack-1`, …); on the server it renders only its children.
 */
function Stack(props: StackProps): ReactNode {
  const render = useUiElement<StackElement>(tagOf, props, {
    properties: propertyDefaults,
    // The server has no custom elements: the children without their layout.
    server: props.children,
  });

  return render(props.children);
}
