import type { ReactNode } from 'react';
import { createElement } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { StatusViewElement } from '../index.js';
import type { StatusViewProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { StatusView };

// The props that become properties of the element, with the value for "not set".
const PROPERTY_DEFAULTS = constant(
  {
    layout: 'inline',
    kind: 'default',
    headline: '',
    subheadline: '',
    heading: '',
    message: '',
    actionLabel: '',
  } as const satisfies Partial<Record<keyof StatusViewElement, unknown>>,
);

const tagOf = createRegistry('status-view', () => class extends StatusViewElement {});

/**
 * The React component of the status view (`StatusViewElement`): why there is nothing (else) to show, inline or as a
 * screen. Its element class is registered on the first render on the client, under a tag of its own
 * (`internal-status-view-1`, …); on the server it renders nothing.
 */
function StatusView(props: StatusViewProps): ReactNode {
  const { icon, logo, footer, hint, children, onAction, ...others } = props;

  const render = useUiElement<StatusViewElement>(tagOf, others, {
    properties: PROPERTY_DEFAULTS,
    events: { action: () => onAction?.() },
  });

  return render(
    icon === undefined ? null : createElement('span', { slot: 'icon', key: 'icon' }, icon),
    logo === undefined ? null : createElement('span', { slot: 'logo', key: 'logo' }, logo),
    footer === undefined ? null : createElement('span', { slot: 'footer', key: 'footer' }, footer),
    hint === undefined ? null : createElement('span', { slot: 'hint', key: 'hint' }, hint),
    children,
  );
}
