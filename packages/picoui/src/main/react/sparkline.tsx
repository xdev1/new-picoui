import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { SparklineElement } from '../index.js';
import type { SparklineProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Sparkline };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  {
    values: [],
    appearance: 'line',
    curve: 'linear',
    tone: 'info',
    label: '',
  } as const satisfies Partial<Record<keyof SparklineElement, unknown>>,
);

const tagOf = createRegistry('sparkline', () => class extends SparklineElement {});

/**
 * The React component of the sparkline (`SparklineElement`): a small line chart without axes. Its element class is
 * registered on the first render on the client, under a tag of its own (`internal-sparkline-1`, …); on the server it
 * renders nothing.
 */
function Sparkline(props: SparklineProps): ReactNode {
  const render = useUiElement<SparklineElement>(tagOf, props, { properties: propertyDefaults });

  return render();
}
