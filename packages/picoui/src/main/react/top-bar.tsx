import type { ReactNode } from 'react';
import { createElement } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type {
  MenuEntry,
  NavTreeFolder,
  NavTreeGroup,
  NavTreeItem,
  NavTreeNavigateDetail,
  TopBarAction,
} from '../index.js';
import { TopBarElement } from '../index.js';
import type { TopBarProps } from './api/index.js';
import { rowSlot } from './row-slot.js';
import { useUiElement } from './use-ui-element.js';

export { TopBar };

// None: one array each, so an unchanged prop is no change.
const noItems = constant<readonly NavTreeItem[]>([]);

const noFolders = constant<readonly NavTreeFolder[]>([]);

const noGroups = constant<readonly NavTreeGroup[]>([]);

const noActions = constant<readonly TopBarAction[]>([]);

const noEntries = constant<readonly MenuEntry[]>([]);

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  {
    headline: '',
    subheadline: '',
    startHref: '',
    items: noItems,
    folders: noFolders,
    groups: noGroups,
    active: '',
    actions: noActions,
    user: null,
    userMenu: noEntries,
  } as const satisfies Partial<Record<keyof TopBarElement, unknown>>,
);

const tagOf = createRegistry('top-bar', () => class extends TopBarElement {});

/**
 * The React component of the top bar (`TopBarElement`): one dark line with the brand, the navigation, the actions
 * and the user. With `onNavigate` the app's router navigates (the element's `navigate` is canceled). Its element
 * class is registered on the first render on the client, under a tag of its own (`internal-top-bar-1`, …); on the
 * server it renders nothing.
 */
function TopBar(props: TopBarProps): ReactNode {
  const { logo, endContent, userMenuHeader, onNavigate, ...others } = props;

  const render = useUiElement<TopBarElement>(tagOf, others, {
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
    logo === undefined ? null : createElement('span', { slot: 'logo', key: 'logo' }, logo),
    rowSlot('end', endContent),
    rowSlot('user-menu-header', userMenuHeader),
  );
}
