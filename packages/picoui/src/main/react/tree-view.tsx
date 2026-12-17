import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type { TreeViewSelectDetail } from '../index.js';
import { TreeViewElement } from '../index.js';
import type { TreeViewProps } from './api/index.js';
import { setChanged, useUiElement } from './use-ui-element.js';

export { TreeView };

// The props that become properties of the element, with the value for "not set".
const PROPERTY_DEFAULTS = constant(
  { nodes: [], label: '' } as const satisfies Partial<Record<keyof TreeViewElement, unknown>>,
);

const tagOf = createRegistry('tree-view', () => class extends TreeViewElement {});

// Whether the element's expanded nodes are these, in any order.
const sameIds = (ids: readonly string[], others: readonly string[]) =>
  ids.length === others.length && ids.every((id) => others.includes(id));

/**
 * The React component of the tree view (`TreeViewElement`): a tree of nodes of any depth, one of them selected. Its
 * element class is registered on the first render on the client, under a tag of its own (`internal-tree-view-1`,
 * …); on the server it renders nothing.
 */
function TreeView(props: TreeViewProps): ReactNode {
  const { onSelect, onToggle, ...others } = props;
  const { selected, expanded } = others;

  const render = useUiElement<TreeViewElement>(tagOf, others, {
    properties: PROPERTY_DEFAULTS,
    // Controlled only when given; the selected node after the nodes, so its path can be expanded, the expanded
    // nodes last, so they are exactly the given ones.
    sync: (element) => {
      if (selected !== undefined) {
        setChanged(element, 'selected', selected);
      }

      if (expanded !== undefined && !sameIds(element.expanded, expanded)) {
        element.expanded = expanded;
      }
    },
    events: {
      select: (_, event) => onSelect?.((event as CustomEvent<TreeViewSelectDetail>).detail.id),
      toggle: (element) => onToggle?.(element.expanded),
    },
  });

  return render();
}
