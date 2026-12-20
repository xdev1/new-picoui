import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { BadgeElement } from '../index.js';
import type { BadgeProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Badge };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  { tone: 'neutral', appearance: 'filled' } as const satisfies Partial<Record<keyof BadgeElement, unknown>>,
);

const tagOf = createRegistry('badge', () => class extends BadgeElement {});

/**
 * The React component of the badge (`BadgeElement`): a short text in a pill, e.g. a status. Its element class is
 * registered on the first render on the client, under a tag of its own (`internal-badge-1`, …); on the server it
 * renders nothing.
 */
function Badge(props: BadgeProps): ReactNode {
  const render = useUiElement<BadgeElement>(tagOf, props, { properties: propertyDefaults });

  return render(props.children);
}
