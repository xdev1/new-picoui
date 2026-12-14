import type { ReactNode } from 'react';
import { createElement } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { FormSectionElement } from '../index.js';
import type { FormSectionProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { FormSection };

// The props that become properties of the element, with the value for "not set".
const PROPERTY_DEFAULTS = constant(
  { heading: '' } as const satisfies Partial<Record<keyof FormSectionElement, unknown>>,
);

const tagOf = createRegistry('form-section', () => class extends FormSectionElement {});

/**
 * The React component of the form section (`FormSectionElement`): a heading with its actions at its end, above its
 * fields. Its element class is registered on the first render on the client, under a tag of its own
 * (`internal-form-section-1`, …); on the server it renders only its children.
 */
function FormSection(props: FormSectionProps): ReactNode {
  const { actions, children } = props;

  const render = useUiElement<FormSectionElement>(tagOf, props, {
    properties: PROPERTY_DEFAULTS,
    // The server has no custom elements: the fields without their section.
    server: children,
  });

  return render(actions === undefined ? null : createElement('span', { slot: 'actions' }, actions), children);
}
