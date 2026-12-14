import type { ReactNode } from 'react';
import { createElement, useLayoutEffect, useState } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { FormLayoutElement } from '../index.js';
import type { FormLayoutProps } from './api/index.js';
import { assignRef } from './assign-ref.js';

export { FormLayout };

const tagOf = createRegistry('form-layout', () => class extends FormLayoutElement {});

/**
 * The React component of the form layout (`FormLayoutElement`): its children one below the other, with `labels="aside"`
 * the fields' labels beside them. Its element class is registered on the first render on the client, under a tag of
 * its own (`internal-form-layout-1`, …); on the server it renders only its children.
 */
function FormLayout(props: FormLayoutProps): ReactNode {
  const { ref, id, className, style, lang, labels, children } = props;
  const [element, setElement] = useState<FormLayoutElement | null>(null);

  useLayoutEffect(() => {
    if (element === null) {
      return;
    }

    if (element.labels !== (labels ?? 'above')) {
      element.labels = labels ?? 'above';
    }
  });

  useLayoutEffect(() => (element === null ? undefined : assignRef(ref, element)), [element, ref]);

  // The server has no custom elements: the fields without their layout.
  if (typeof customElements === 'undefined') {
    return children;
  }

  return createElement(tagOf(), { ref: setElement, id, className, style, lang }, children);
}
