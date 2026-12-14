import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { FormLayoutElement } from '../index.js';
import type { FormLayoutProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { FormLayout };

// The props that become properties of the element, with the value for "not set".
const PROPERTY_DEFAULTS = constant(
  { labels: 'above' } as const satisfies Partial<Record<keyof FormLayoutElement, unknown>>,
);

const tagOf = createRegistry('form-layout', () => class extends FormLayoutElement {});

/**
 * The React component of the form layout (`FormLayoutElement`): its children one below the other, with `labels="aside"`
 * the fields' labels beside them. Its element class is registered on the first render on the client, under a tag of
 * its own (`internal-form-layout-1`, …); on the server it renders only its children.
 */
function FormLayout(props: FormLayoutProps): ReactNode {
  const render = useUiElement<FormLayoutElement>(tagOf, props, {
    properties: PROPERTY_DEFAULTS,
    // The server has no custom elements: the fields without their layout.
    server: props.children,
  });

  return render(props.children);
}
