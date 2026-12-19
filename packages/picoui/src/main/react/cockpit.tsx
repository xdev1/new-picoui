import type { ReactNode } from 'react';
import { createElement } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type {
  CockpitCloseDetail,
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
const NO_ITEMS = constant<readonly NavTreeItem[]>([]);

const NO_FOLDERS = constant<readonly NavTreeFolder[]>([]);

const NO_GROUPS = constant<readonly NavTreeGroup[]>([]);

const NO_ACTIONS = constant<readonly TopBarAction[]>([]);

const NO_ENTRIES = constant<readonly MenuEntry[]>([]);

const NO_IDS = constant<readonly string[]>([]);

// The props that become properties of the element, with the value for "not set".
const PROPERTY_DEFAULTS = constant(
  {
    headline: '',
    subheadline: '',
    items: NO_ITEMS,
    folders: NO_FOLDERS,
    groups: NO_GROUPS,
    active: '',
    nav: 'top',
    startPage: false,
    startHref: '#',
    actions: NO_ACTIONS,
    user: null,
    userMenu: NO_ENTRIES,
    open: NO_IDS,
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
  const { logo, end, startPage, children, onNavigate, onClose, ...rest } = props;
  // An element as the start page: the app's own, and the start page is on.
  const ownStartPage = typeof startPage === 'object' ? startPage : undefined;
  const others = startPage === undefined ? rest : { ...rest, startPage: startPage !== false };

  const render = useUiElement<CockpitElement>(tagOf, others, {
    properties: PROPERTY_DEFAULTS,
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
    rowSlot('end', end),
    rowSlot('start-page', ownStartPage),
    children,
  );
}
