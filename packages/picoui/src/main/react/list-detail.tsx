import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type { ListDetailSelectDetail } from '../index.js';
import { ListDetailElement } from '../index.js';
import type { ListDetailProps } from './api/index.js';
import { setChanged, useUiElement } from './use-ui-element.js';

export { ListDetail };

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  { items: [], groups: [], label: '', listWidth: '20em', resizable: false } as const satisfies Partial<
    Record<keyof ListDetailElement, unknown>
  >,
);

const tagOf = createRegistry('list-detail', () => class extends ListDetailElement {});

/**
 * The React component of the list with its detail (`ListDetailElement`): a list of entries and, beside it, the chosen
 * one's content, its children. Its element class is registered on the first render on the client, under a tag of its
 * own (`internal-list-detail-1`, …); on the server it renders only its children.
 */
function ListDetail(props: ListDetailProps): ReactNode {
  const { topContent, emptyContent, children, onSelect, onResize, ...others } = props;
  const { selected } = others;

  const render = useUiElement<ListDetailElement>(tagOf, others, {
    properties: propertyDefaults,
    // Controlled only when given.
    sync: (element) => {
      if (selected !== undefined) {
        setChanged(element, 'selected', selected);
      }
    },
    events: {
      select: (_, event) => onSelect?.((event as CustomEvent<ListDetailSelectDetail>).detail.id),
      resize: (element) => onResize?.(element.listWidth),
    },
    server: children,
  });

  return render(
    topContent === undefined ? null : <span slot="top" key="top">{topContent}</span>,
    emptyContent === undefined ? null : <span slot="empty" key="empty">{emptyContent}</span>,
    children,
  );
}
