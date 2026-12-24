import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { MeterElement } from '../index.js';
import type { MeterProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Meter };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  {
    value: 0,
    max: 100,
    label: '',
    valueText: '',
    tone: 'info',
    color: '',
  } as const satisfies Partial<Record<keyof MeterElement, unknown>>,
);

const tagOf = createRegistry('meter', () => class extends MeterElement {});

/**
 * The React component of the meter (`MeterElement`): a bar that shows how much of something is used or reached. Its
 * element class is registered on the first render on the client, under a tag of its own (`internal-meter-1`, …); on
 * the server it renders nothing.
 */
function Meter(props: MeterProps): ReactNode {
  const render = useUiElement<MeterElement>(tagOf, props, { properties: propertyDefaults });

  return render();
}
