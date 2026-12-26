import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type { TileNavigateDetail } from '../index.js';
import { TileElement } from '../index.js';
import type { TileProps } from './api/index.js';
import { rowSlot } from './row-slot.js';
import { useUiElement } from './use-ui-element.js';

export { Tile };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  {
    heading: '',
    description: '',
    href: '',
    disabled: false,
  } as const satisfies Partial<Record<keyof TileElement, unknown>>,
);

const tagOf = createRegistry('tile', () => class extends TileElement {});

/**
 * The React component of the tile (`TileElement`): a card that is one button, with an icon, a title and a
 * description. With `onNavigate` the app's router navigates (the element's `navigate` is canceled). Its element
 * class is registered on the first render on the client, under a tag of its own (`internal-tile-1`, …); on the
 * server it renders nothing.
 */
function Tile(props: TileProps): ReactNode {
  const { icon, end, onNavigate, ...others } = props;

  const render = useUiElement<TileElement>(tagOf, others, {
    properties: propertyDefaults,
    events: {
      navigate: (_element, event) => {
        if (onNavigate !== undefined) {
          event.preventDefault();
          onNavigate((event as CustomEvent<TileNavigateDetail>).detail.href);
        }
      },
    },
  });

  return render(icon === undefined ? null : <span slot="icon">{icon}</span>, rowSlot('end', end));
}
