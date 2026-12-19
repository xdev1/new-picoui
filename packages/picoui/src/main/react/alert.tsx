import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { AlertElement } from '../index.js';
import type { AlertProps } from './api/index.js';
import { rowSlot } from './row-slot.js';
import { useUiElement } from './use-ui-element.js';

export { Alert };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  { tone: 'info', heading: '', banner: false, closable: false } as const satisfies Partial<
    Record<keyof AlertElement, unknown>
  >,
);

const tagOf = createRegistry('alert', () => class extends AlertElement {});

/**
 * The React component of the alert (`AlertElement`): a message in the page's flow, in the color and with the icon
 * of its tone. Its element class is registered on the first render on the client, under a tag of its own
 * (`internal-alert-1`, …); on the server it renders only its children.
 */
function Alert(props: AlertProps): ReactNode {
  const { actions, children, onClose, ...others } = props;

  const render = useUiElement<AlertElement>(tagOf, others, {
    properties: propertyDefaults,
    events: { close: () => onClose?.() },
    // The server has no custom elements: the message without its box.
    server: children,
  });

  return render(rowSlot('actions', actions), children);
}
