import type { ReactNode } from 'react';
import { createElement } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type {
  CockpitCloseDetail,
  CockpitPage,
  MenuEntry,
  NavTreeFolder,
  NavTreeGroup,
  NavTreeItem,
  NavTreeNavigateDetail,
  TopBarAction,
} from '../index.js';
import { CockpitElement } from '../index.js';
import type { CockpitProps } from './api/index.js';
import { rowSlot } from './row-slot.js';
import { useUiElement } from './use-ui-element.js';

export { Cockpit };

// None: one array each, so an unchanged prop is no change.
const noItems = constant<readonly NavTreeItem[]>([]);

const noFolders = constant<readonly NavTreeFolder[]>([]);

const noGroups = constant<readonly NavTreeGroup[]>([]);

const noActions = constant<readonly TopBarAction[]>([]);

const noEntries = constant<readonly MenuEntry[]>([]);

const noIds = constant<readonly string[]>([]);

const noPages = constant<readonly CockpitPage[]>([]);

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  {
    headline: '',
    subheadline: '',
    items: noItems,
    folders: noFolders,
    groups: noGroups,
    active: '',
    nav: 'top',
    startPage: false,
    startHref: '#',
    startLabel: '',
    startIcon: '',
    actions: noActions,
    user: null,
    userMenu: noEntries,
    open: noIds,
    pages: noPages,
  } as const satisfies Partial<Record<keyof CockpitElement, unknown>>,
);

const tagOf = createRegistry('cockpit', () => class extends CockpitElement {});

/**
 * The React component of the cockpit (`CockpitElement`): the frame of an app, its navigation, a start page and a
 * taskbar around its content, the children. With `onNavigate` the app's router navigates (the element's `navigate`
 * is canceled); `onClose` removes a task. Its element class is registered on the first render on the client, under a
 * tag of its own (`internal-cockpit-1`, …); on the server it renders only its children.
 */
function Cockpit(props: CockpitProps): ReactNode {
  const { logo, endContent, userMenuHeader, startPage, children, onNavigate, onClose, ...rest } = props;
  // An element as the start page: the app's own, and the start page is on.
  const ownStartPage = typeof startPage === 'object' ? startPage : undefined;
  const others = startPage === undefined ? rest : { ...rest, startPage: startPage !== false };

  const render = useUiElement<CockpitElement>(tagOf, others, {
    properties: propertyDefaults,
    events: {
      navigate: (_element, event) => {
        if (onNavigate !== undefined) {
          const { id, href } = (event as CustomEvent<NavTreeNavigateDetail>).detail;

          event.preventDefault();
          onNavigate(id, href);
        }
      },
      close: (_element, event) => onClose?.((event as CustomEvent<CockpitCloseDetail>).detail.id),
    },
    server: children,
  });

  return render(
    logo === undefined ? null : createElement('span', { slot: 'logo', key: 'logo' }, logo),
    rowSlot('end', endContent),
    rowSlot('user-menu-header', userMenuHeader),
    rowSlot('start-page', ownStartPage),
    children,
  );
}
