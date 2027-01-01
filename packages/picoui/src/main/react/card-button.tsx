import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type { CardButtonNavigateDetail } from '../index.js';
import { CardButtonElement } from '../index.js';
import type { CardButtonProps } from './api/index.js';
import { rowSlot } from './row-slot.js';
import { useUiElement } from './use-ui-element.js';

export { CardButton };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  {
    heading: '',
    description: '',
    href: '',
    disabled: false,
  } as const satisfies Partial<Record<keyof CardButtonElement, unknown>>,
);

const tagOf = createRegistry('card-button', () => class extends CardButtonElement {});

/**
 * The React component of the card button (`CardButtonElement`): a card that is one button, with an icon, a title and a
 * description. With `onNavigate` the app's router navigates (the element's `navigate` is canceled). Its element
 * class is registered on the first render on the client, under a tag of its own (`internal-card-button-1`, …); on the
 * server it renders nothing.
 */
function CardButton(props: CardButtonProps): ReactNode {
  const { icon, endContent, onNavigate, ...others } = props;

  const render = useUiElement<CardButtonElement>(tagOf, others, {
    properties: propertyDefaults,
    events: {
      navigate: (_element, event) => {
        if (onNavigate !== undefined) {
          event.preventDefault();
          onNavigate((event as CustomEvent<CardButtonNavigateDetail>).detail.href);
        }
      },
    },
  });

  return render(icon === undefined ? null : <span slot="icon">{icon}</span>, rowSlot('end', endContent));
}
