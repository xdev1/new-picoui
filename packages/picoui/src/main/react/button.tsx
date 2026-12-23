import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { ButtonElement } from '../index.js';
import type { ButtonProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Button };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  {
    type: 'submit',
    variant: 'secondary',
    danger: false,
    size: 'medium',
    disabled: false,
    name: '',
    value: '',
  } as const satisfies Partial<Record<keyof ButtonElement, unknown>>,
);

const tagOf = createRegistry('button', () => class extends ButtonElement {});

/**
 * The React component of the button (`ButtonElement`), with the theme of the nearest `AppRoot`. Its
 * element class is registered on the first render on the client, under a tag of its own (`internal-button-1`, …); on
 * the server it renders nothing.
 */
function Button(props: ButtonProps): ReactNode {
  const { form } = props;

  const render = useUiElement<ButtonElement>(tagOf, props, {
    properties: propertyDefaults,
    // An attribute: the element's property `form` is the form itself.
    sync: (element) => {
      if (form === undefined) {
        element.removeAttribute('form');
      } else {
        element.setAttribute('form', form);
      }
    },
  });

  return render(props.children);
}
