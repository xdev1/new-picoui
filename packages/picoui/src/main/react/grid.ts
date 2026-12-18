import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { GridElement } from '../index.js';
import type { GridProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Grid };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  { gap: 'medium', minColumnWidth: '15em' } as const satisfies Partial<Record<keyof GridElement, unknown>>,
);

const tagOf = createRegistry('grid', () => class extends GridElement {});

/**
 * The React component of the grid (`GridElement`): its children in columns of equal width, as many as fit. Its element class is registered on the first render on
 * the client, under a tag of its own (`internal-grid-1`, …); on the server it renders only its children.
 */
function Grid(props: GridProps): ReactNode {
  const render = useUiElement<GridElement>(tagOf, props, {
    properties: propertyDefaults,
    // The server has no custom elements: the children without their layout.
    server: props.children,
  });

  return render(props.children);
}
