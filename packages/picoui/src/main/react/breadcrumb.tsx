import type { ReactNode } from 'react';
import { createElement } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type { BreadcrumbNavigateDetail, BreadcrumbItem as ElementBreadcrumbItem } from '../index.js';
import { BreadcrumbElement } from '../index.js';
import type { BreadcrumbProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Breadcrumb };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  { label: '', compact: false } as const satisfies Partial<Record<keyof BreadcrumbElement, unknown>>,
);

const tagOf = createRegistry('breadcrumb', () => class extends BreadcrumbElement {});

const sameItems = (a: readonly ElementBreadcrumbItem[], b: readonly ElementBreadcrumbItem[]) =>
  a.length === b.length
  && a.every((item, index) =>
    item.label === b[index]!.label && item.href === b[index]!.href && item.icon === b[index]!.icon
  );

/**
 * The React component of the breadcrumb (`BreadcrumbElement`): the way to the current page. With `onNavigate` the
 * app's router navigates (the element's `navigate` is canceled). Its element class is registered on the first
 * render on the client, under a tag of its own (`internal-breadcrumb-1`, …); a server renders the element with its shadow root as markup.
 */
function Breadcrumb(props: BreadcrumbProps): ReactNode {
  const { items = [], onNavigate, ...others } = props;

  // An entry's text is the element's own; anything else React renders is in the entry's slot (below).
  const elementItems = items.map(({ label, href, icon }): ElementBreadcrumbItem => ({
    label: typeof label === 'string' || typeof label === 'number' ? String(label) : '',
    ...(href === undefined ? {} : { href }),
    ...(icon === undefined ? {} : { icon }),
  }));

  const render = useUiElement<BreadcrumbElement>(tagOf, others, {
    properties: propertyDefaults,
    sync: (element) => {
      if (!sameItems(element.items, elementItems)) {
        element.items = elementItems;
      }
    },
    // A server renders the breadcrumb itself, with these entries.
    type: BreadcrumbElement,
    viewProps: { items: elementItems },
    events: {
      navigate: (_element, event) => {
        if (onNavigate !== undefined) {
          event.preventDefault();
          onNavigate((event as CustomEvent<BreadcrumbNavigateDetail>).detail.href);
        }
      },
    },
  });

  return render(
    ...items.map(({ label }, index) =>
      typeof label === 'string' || typeof label === 'number'
        ? null
        : createElement('span', { slot: `item-${index}`, key: `item-${index}` }, label)
    ),
  );
}
