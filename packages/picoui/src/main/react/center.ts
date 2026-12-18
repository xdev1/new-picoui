import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { CenterElement } from '../index.js';
import type { CenterProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Center };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  { maxWidth: '60em', gutter: 'none' } as const satisfies Partial<Record<keyof CenterElement, unknown>>,
);

const tagOf = createRegistry('center', () => class extends CenterElement {});

/**
 * The React component of the center (`CenterElement`): its content in a column of at most `maxWidth`, centered. Its element class is registered on the first render on
 * the client, under a tag of its own (`internal-center-1`, …); on the server it renders only its children.
 */
function Center(props: CenterProps): ReactNode {
  const render = useUiElement<CenterElement>(tagOf, props, {
    properties: propertyDefaults,
    // The server has no custom elements: the children without their layout.
    server: props.children,
  });

  return render(props.children);
}
