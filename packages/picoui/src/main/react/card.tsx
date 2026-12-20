import type { ReactNode } from 'react';
import { createElement } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { CardElement } from '../index.js';
import type { CardProps } from './api/index.js';
import { rowSlot } from './row-slot.js';
import { useUiElement } from './use-ui-element.js';

export { Card };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  { heading: '' } as const satisfies Partial<Record<keyof CardElement, unknown>>,
);

const tagOf = createRegistry('card', () => class extends CardElement {});

/**
 * The React component of the card (`CardElement`): a surface with a frame, with a heading and its actions above
 * its content and a footer below it. Its element class is registered on the first render on the client, under a tag
 * of its own (`internal-card-1`, …); a server renders the element with its shadow root as markup.
 */
function Card(props: CardProps): ReactNode {
  const { actions, footer, children } = props;

  const render = useUiElement<CardElement>(tagOf, props, {
    properties: propertyDefaults,
    // A server renders the card itself, its shadow root as markup.
    type: CardElement,
  });

  return render(
    rowSlot('actions', actions),
    footer === undefined ? null : createElement('span', { slot: 'footer', key: 'footer' }, footer),
    children,
  );
}
