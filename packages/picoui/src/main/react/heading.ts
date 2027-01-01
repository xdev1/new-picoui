import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { HeadingElement } from '../index.js';
import type { HeadingProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Heading };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  { level: 2, size: null } as const satisfies Partial<Record<keyof HeadingElement, unknown>>,
);

const tagOf = createRegistry('heading', () => class extends HeadingElement {});

/**
 * The React component of the heading (`HeadingElement`): a heading of the page's outline, its size
 * the theme's for its level, or for another one. Its element class is registered on the first
 * render on the client, under a tag of its own (`internal-heading-1`, …); on the server it renders
 * only its children.
 */
function Heading(props: HeadingProps): ReactNode {
  const render = useUiElement<HeadingElement>(tagOf, props, {
    properties: propertyDefaults,
    // The server has no custom elements: the text alone.
    server: props.children,
  });

  return render(props.children);
}
