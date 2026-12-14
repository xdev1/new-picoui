import type { ReactNode } from 'react';
import { createElement, useLayoutEffect, useState } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { FormSectionElement } from '../index.js';
import type { FormSectionProps } from './api/index.js';
import { useProvidedConfig } from './app-root.js';
import { assignRef } from './assign-ref.js';

export { FormSection };

const tagOf = createRegistry('form-section', () => class extends FormSectionElement {});

/**
 * The React component of the form section (`FormSectionElement`): a heading with its actions at its end, above its
 * fields. Its element class is registered on the first render on the client, under a tag of its own
 * (`internal-form-section-1`, …); on the server it renders only its children.
 */
function FormSection(props: FormSectionProps): ReactNode {
  const { ref, id, className, style, lang, heading, actions, children } = props;
  const [element, setElement] = useState<FormSectionElement | null>(null);

  useProvidedConfig(element);

  useLayoutEffect(() => {
    if (element !== null && element.heading !== (heading ?? '')) {
      element.heading = heading ?? '';
    }
  });

  useLayoutEffect(() => (element === null ? undefined : assignRef(ref, element)), [element, ref]);

  // The server has no custom elements: the fields without their section.
  if (typeof customElements === 'undefined') {
    return children;
  }

  return createElement(
    tagOf(),
    { ref: setElement, id, className, style, lang },
    actions === undefined ? null : createElement('span', { slot: 'actions' }, actions),
    children,
  );
}
