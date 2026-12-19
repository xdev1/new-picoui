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
const NO_ITEMS = constant<readonly NavTreeItem[]>([]);

const NO_FOLDERS = constant<readonly NavTreeFolder[]>([]);

const NO_IDS = constant<readonly string[]>([]);

// The props that become properties of the element, with the value for "not set".
const PROPERTY_DEFAULTS = constant(
  {
    items: NO_ITEMS,
    folders: NO_FOLDERS,
    headline: '',
    headlineIcon: '',
    active: '',
    marked: NO_IDS,
    collapsibleGroups: false,
    collapsedFolders: false,
    groupDisplay: 'sections',
    density: 'normal',
  } as const satisfies Partial<Record<keyof NavTreeElement, unknown>>,
);

const tagOf = createRegistry('nav-tree', () => class extends NavTreeElement {});

/**
 * The React component of the nav tree (`NavTreeElement`): the navigation tree of a sidebar. With `onNavigate` the
 * app's router navigates (the element's `navigate` is canceled). Its element class is registered on the first render
 * on the client, under a tag of its own (`internal-nav-tree-1`, …); on the server it renders nothing.
 */
function NavTree(props: NavTreeProps): ReactNode {
  const { top, bottom, onNavigate, ...others } = props;

  const render = useUiElement<NavTreeElement>(tagOf, others, {
    properties: PROPERTY_DEFAULTS,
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
    top === undefined ? null : createElement('span', { slot: 'top', key: 'top' }, top),
    bottom === undefined ? null : createElement('span', { slot: 'bottom', key: 'bottom' }, bottom),
  );
}
