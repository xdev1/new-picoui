import type { CockpitElement, TopBarAction } from '../../../../main/index.js';
import '../../../../main/ui/index.js';

import { icons } from '../../../icons.js';
import type { PlaygroundFlag, PlaygroundSetting, PlaygroundState } from '../../../playground/controls.js';
import { createControls, partOf } from '../../../playground/controls.js';
import { navFolders, navGroups, navItems } from '../../nav-tree/data.js';
import './playground.css';

export { CockpitPlayground as PagePlayground };

// The element's settings with a set of values (the attribute), and the width of the window around it.
const settings: readonly PlaygroundSetting[] = [
  { name: 'nav', values: ['top', 'side'], start: 'top' },
  { name: 'width', values: ['wide', 'narrow (drawer)'], start: 'wide' },
];

// What the app gives it.
const flags: readonly PlaygroundFlag[] = [
  { name: 'start-page', on: true },
  { name: 'actions', label: 'Actions', on: true },
  { name: 'user', label: 'User', on: true },
  { name: 'pinned', label: 'Pinned in the narrow layout' },
];

const markup = /* html */ `
  <div class="app-window cockpit-playground__window" data-part="window">
    <ui-cockpit headline="Back Office" subheadline="Acme Corporate" data-part="cockpit">
      <main class="app-page" data-part="page"></main>
    </ui-cockpit>
  </div>
`;

// The playground of the page "Cockpit": the frame of a made-up app in a window, and above it a control per attribute,
// what the app gives it and the window's width. A choice opens its item (the taskbar), a closed task goes.
// A light DOM element, exported and not registered: the explorer registers it.
class CockpitPlayground extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (!this.#rendered) {
      this.#rendered = true;
      this.#render();
    }
  }

  #render(): void {
    this.innerHTML = markup;

    const frame = partOf<HTMLElement>(this, 'window');
    const cockpit = partOf<CockpitElement>(this, 'cockpit');
    const page = partOf<HTMLElement>(this, 'page');
    const show = (id: string) => {
      cockpit.active = id;
      page.textContent = navItems.find((item) => item.id === id)?.label ?? '';
    };

    cockpit.items = navItems.filter((item) => item.id !== 'home'); // the cockpit has its own "Home"
    cockpit.folders = navFolders;
    cockpit.groups = navGroups;
    frame.before(createControls({ settings, flags, onChange: (state) => apply(frame, cockpit, state) }));

    cockpit.addEventListener('navigate', (event) => {
      const { id } = event.detail;

      event.preventDefault();
      cockpit.open = id === '' || cockpit.open.includes(id) ? cockpit.open : [...cockpit.open, id];
      show(id);
    });

    cockpit.addEventListener('close', (event) => {
      cockpit.open = cockpit.open.filter((id) => id !== event.detail.id);
      show(cockpit.active === event.detail.id ? (cockpit.open.at(-1) ?? '') : cockpit.active);
    });
  }
}

function apply(frame: HTMLElement, cockpit: CockpitElement, state: PlaygroundState): void {
  const pinned = state.flag('pinned');

  cockpit.setAttribute('nav', state.setting('nav'));
  cockpit.startPage = state.flag('start-page');
  cockpit.actions = state.flag('actions') ? actionsOf(pinned) : [];
  cockpit.user = state.flag('user') ? { name: 'Anna Schmidt', detail: 'Administrator', pinned } : null;
  cockpit.userMenu = state.flag('user')
    ? [{ label: 'Profile', icon: icons.user }, { label: 'Sign out', icon: icons.logout }]
    : [];
  frame.toggleAttribute('data-narrow', state.setting('width') !== 'wide');
}

function actionsOf(pinned: boolean): readonly TopBarAction[] {
  return [
    { id: 'notifications', label: 'Notifications', icon: icons.bell, pinned },
    {
      id: 'settings',
      label: 'Settings',
      icon: icons.settings,
      menu: [{ label: 'Language' }, { label: 'Appearance' }],
    },
  ];
}
