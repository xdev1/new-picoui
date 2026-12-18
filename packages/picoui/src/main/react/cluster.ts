import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { ClusterElement } from '../index.js';
import type { ClusterProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Cluster };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  { gap: 'medium', align: 'center', justify: 'start' } as const satisfies Partial<
    Record<keyof ClusterElement, unknown>
  >,
);

const tagOf = createRegistry('cluster', () => class extends ClusterElement {});

/**
 * The React component of the cluster (`ClusterElement`): its children side by side in a row that wraps. Its element class is registered on the first render on
 * the client, under a tag of its own (`internal-cluster-1`, …); on the server it renders only its children.
 */
function Cluster(props: ClusterProps): ReactNode {
  const render = useUiElement<ClusterElement>(tagOf, props, {
    properties: propertyDefaults,
    // The server has no custom elements: the children without their layout.
    server: props.children,
  });

  return render(props.children);
}
