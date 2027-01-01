import type { ReactNode } from 'react';
import { createElement } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type { NavTreeFolder, NavTreeItem, NavTreeNavigateDetail } from '../index.js';
import { NavTreeElement } from '../index.js';
import type { NavTreeProps } from './api/index.js';
import { useUiElement } from './use-ui-element.js';

export { NavTree };

// None: one array each, so an unchanged prop is no change.
const noItems = constant<readonly NavTreeItem[]>([]);

const noFolders = constant<readonly NavTreeFolder[]>([]);

const noIds = constant<readonly string[]>([]);

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  {
    items: noItems,
    folders: noFolders,
    headline: '',
    headlineIcon: '',
    active: '',
    marked: noIds,
    collapsedFolders: false,
    groupDisplay: 'sections',
    density: 'normal',
    selectionAppearance: 'accent',
  } as const satisfies Partial<Record<keyof NavTreeElement, unknown>>,
);

const tagOf = createRegistry('nav-tree', () => class extends NavTreeElement {});

/**
 * The React component of the nav tree (`NavTreeElement`): the navigation tree of a sidebar. With `onNavigate` the
 * app's router navigates (the element's `navigate` is canceled). Its element class is registered on the first render
 * on the client, under a tag of its own (`internal-nav-tree-1`, …); on the server it renders nothing.
 */
function NavTree(props: NavTreeProps): ReactNode {
  const { topContent, bottomContent, onNavigate, ...others } = props;

  const render = useUiElement<NavTreeElement>(tagOf, others, {
    properties: propertyDefaults,
    events: {
      navigate: (_element, event) => {
        if (onNavigate !== undefined) {
          const { id, href } = (event as CustomEvent<NavTreeNavigateDetail>).detail;

          event.preventDefault();
          onNavigate(id, href);
        }
      },
    },
  });

  return render(
    topContent === undefined ? null : createElement('span', { slot: 'top', key: 'top' }, topContent),
    bottomContent === undefined
      ? null
      : createElement('span', { slot: 'bottom', key: 'bottom' }, bottomContent),
  );
}
