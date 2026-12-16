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
import { useUiElement } from './use-ui-element.js';

export { TopBar };

// None: one array each, so an unchanged prop is no change.
const NO_ITEMS = constant<readonly NavTreeItem[]>([]);

const NO_FOLDERS = constant<readonly NavTreeFolder[]>([]);

const NO_GROUPS = constant<readonly NavTreeGroup[]>([]);

const NO_ACTIONS = constant<readonly TopBarAction[]>([]);

const NO_ENTRIES = constant<readonly MenuEntry[]>([]);

// The props that become properties of the element, with the value for "not set".
const PROPERTY_DEFAULTS = constant(
  {
    headline: '',
    subheadline: '',
    startHref: '',
    items: NO_ITEMS,
    folders: NO_FOLDERS,
    groups: NO_GROUPS,
    active: '',
    actions: NO_ACTIONS,
    user: null,
    userMenu: NO_ENTRIES,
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
  const { logo, end, onNavigate } = props;

  const render = useUiElement<TopBarElement>(tagOf, props, {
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
    logo === undefined ? null : createElement('span', { slot: 'logo', key: 'logo' }, logo),
    end === undefined ? null : createElement('span', { slot: 'end', key: 'end' }, end),
  );
}
