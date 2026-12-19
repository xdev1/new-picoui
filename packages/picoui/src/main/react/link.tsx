import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type { LinkNavigateDetail } from '../index.js';
import { LinkElement } from '../index.js';
import type { LinkProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Link };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  { href: '', target: '', rel: '' } as const satisfies Partial<Record<keyof LinkElement, unknown>>,
);

const tagOf = createRegistry('link', () => class extends LinkElement {});

/**
 * The React component of the link (`LinkElement`): with an `href` a link of its own, without one the look of the
 * link in its children (a router's link component). With `onNavigate` the app's router navigates (the element's
 * `navigate` is canceled). Its element class is registered on the first render on the client, under a tag of its
 * own (`internal-link-1`, …); on the server it renders only its children.
 */
function Link(props: LinkProps): ReactNode {
  const { children, onNavigate, ...others } = props;

  const render = useUiElement<LinkElement>(tagOf, others, {
    properties: propertyDefaults,
    events: {
      navigate: (_element, event) => {
        if (onNavigate !== undefined) {
          event.preventDefault();
          onNavigate((event as CustomEvent<LinkNavigateDetail>).detail.href);
        }
      },
    },
    // The server has no custom elements: the link's content.
    server: children,
  });

  return render(children);
}
