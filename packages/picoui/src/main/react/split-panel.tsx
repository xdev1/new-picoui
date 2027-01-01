import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { SplitPanelElement } from '../index.js';
import type { SplitPanelProps } from './api/index.js';
import { rowSlot } from './row-slot.js';
import { setChanged, useUiElement } from './use-ui-element.js';

export { SplitPanel };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  {
    primary: 'start',
    min: '',
    max: '',
    orientation: 'horizontal',
    disabled: false,
    singleBelow: '',
    shown: 'end',
    label: '',
  } as const satisfies Partial<Record<keyof SplitPanelElement, unknown>>,
);

const tagOf = createRegistry('split-panel', () => class extends SplitPanelElement {});

/**
 * The React component of the split panel (`SplitPanelElement`): two panes, `start` and `end`, with a divider between
 * them that the user drags. Its element class is registered on the first render on the client, under a tag of its own
 * (`internal-split-panel-1`, …); on the server it renders nothing.
 */
function SplitPanel(props: SplitPanelProps): ReactNode {
  const { position, startContent, endContent, onInput, onChange, onToggle, ...others } = props;

  const render = useUiElement<SplitPanelElement>(tagOf, others, {
    properties: propertyDefaults,
    // Controlled only when given: else the element keeps where the user put the divider.
    sync: (element) => {
      if (position !== undefined) {
        setChanged(element, 'position', position);
      }
    },
    events: {
      input: (element) => onInput?.(element.position),
      change: (element) => onChange?.(element.position),
      toggle: (element) => onToggle?.(element.single),
    },
  });

  // Without a box of their own: the app's content is its pane's own child, which may fill the pane.
  return render(rowSlot('start', startContent), rowSlot('end', endContent));
}
