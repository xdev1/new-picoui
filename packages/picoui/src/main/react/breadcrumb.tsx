import type { ReactNode } from 'react';
import { Children, createElement, isValidElement } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type { BreadcrumbNavigateDetail, BreadcrumbItem as ElementBreadcrumbItem } from '../index.js';
import { BreadcrumbElement, BreadcrumbItemElement } from '../index.js';
import type { BreadcrumbItemProps, BreadcrumbProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { Breadcrumb, BreadcrumbItem };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  { label: '', compact: false } as const satisfies Partial<Record<keyof BreadcrumbElement, unknown>>,
);

// The item's props that become properties of its element, with the value for "not set".
const itemPropertyDefaults = constant(
  { href: '' } as const satisfies Partial<Record<keyof BreadcrumbItemElement, unknown>>,
);

const tagOf = createRegistry('breadcrumb', () => class extends BreadcrumbElement {});
const itemTagOf = createRegistry('breadcrumb-item', () => class extends BreadcrumbItemElement {});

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
  const { items = [], children, onNavigate, ...others } = props;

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
    viewProps: { items: elementItems.length > 0 ? elementItems : itemsOf(children) },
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
    children,
    ...items.map(({ label }, index) =>
      typeof label === 'string' || typeof label === 'number'
        ? null
        : createElement('span', { slot: `item-${index}`, key: `item-${index}` }, label)
    ),
  );
}

/**
 * An entry of a `Breadcrumb` (`BreadcrumbItemElement`), as its child, in place of the breadcrumb's
 * `items`: its text is the label, `href` where it leads. Never shown itself: the breadcrumb reads it
 * and follows its changes.
 *
 * ```tsx
 * <Breadcrumb>
 *   <BreadcrumbItem href="/">Home</BreadcrumbItem>
 *   <BreadcrumbItem>Boards</BreadcrumbItem>
 * </Breadcrumb>
 * ```
 */
function BreadcrumbItem(props: BreadcrumbItemProps): ReactNode {
  const render = useUiElement<BreadcrumbItemElement>(itemTagOf, props, {
    properties: itemPropertyDefaults,
    // A server's markup has the item too, as the browser's render has it: the breadcrumb around it is
    // rendered there.
    server: createElement(
      itemTagOf(),
      { href: props.href === undefined || props.href === '' ? undefined : props.href, hidden: true },
      props.children,
    ),
  });

  return render(props.children);
}

// The entries of a breadcrumb's `BreadcrumbItem` children, for a server's markup: no element reads
// them there.
function itemsOf(children: ReactNode): readonly ElementBreadcrumbItem[] {
  return Children.toArray(children).flatMap((child): ElementBreadcrumbItem[] => {
    if (!isValidElement<BreadcrumbItemProps>(child) || child.type !== BreadcrumbItem) {
      return [];
    }

    const { href, children: label } = child.props;

    return [{ label: textOf(label), ...(href === undefined || href === '' ? {} : { href }) }];
  });
}

// The text among what React renders, as an element's `textContent` has it, without the white space around it.
function textOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((each) => (typeof each === 'string' || typeof each === 'number' ? String(each) : ''))
    .join('')
    .trim();
}
