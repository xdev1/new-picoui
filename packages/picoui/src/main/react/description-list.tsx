import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import { DescriptionListElement, DescriptionListItemElement } from '../index.js';
import type { DescriptionListItemProps, DescriptionListProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { DescriptionList, DescriptionListItem };

// The props that become properties of the item element, with the value for "not set".
const itemPropertyDefaults = constant(
  { label: '' } as const satisfies Partial<Record<keyof DescriptionListItemElement, unknown>>,
);

const tagOf = createRegistry('description-list', () => class extends DescriptionListElement {});
const itemTagOf = createRegistry('description-list-item', () => class extends DescriptionListItemElement {});

/**
 * The React component of the description list (`DescriptionListElement`): labels with their values, its
 * children `DescriptionListItem`s. Its element class is registered on the first render on the client, under a tag
 * of its own (`internal-description-list-1`, …); on the server it renders only its children.
 */
function DescriptionList(props: DescriptionListProps): ReactNode {
  const render = useUiElement<DescriptionListElement>(tagOf, props, {
    properties: {},
    // The server has no custom elements: the entries without their list.
    server: props.children,
  });

  return render(props.children);
}

/**
 * An entry of a `DescriptionList` (`DescriptionListItemElement`): its `label` and, as its children, the value. On
 * the server it renders only its children.
 */
function DescriptionListItem(props: DescriptionListItemProps): ReactNode {
  const render = useUiElement<DescriptionListItemElement>(itemTagOf, props, {
    properties: itemPropertyDefaults,
    server: props.children,
  });

  return render(props.children);
}
