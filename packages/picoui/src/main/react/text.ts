import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { TextElement } from '../index.js';
import type { TextProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Text };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  { size: 'medium', tone: 'neutral' } as const satisfies Partial<Record<keyof TextElement, unknown>>,
);

const tagOf = createRegistry('text', () => class extends TextElement {});

/**
 * The React component of the text (`TextElement`): a text, e.g. a paragraph, in one of the theme's
 * three text sizes and in the color of its tone. Its element class is registered on the first
 * render on the client, under a tag of its own (`internal-text-1`, …); on the server it renders
 * only its children.
 */
function Text(props: TextProps): ReactNode {
  const render = useUiElement<TextElement>(tagOf, props, {
    properties: propertyDefaults,
    // The server has no custom elements: the text alone.
    server: props.children,
  });

  return render(props.children);
}
