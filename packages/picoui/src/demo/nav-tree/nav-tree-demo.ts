import type {
  AppRootElement,
  MenuEntry,
  NavTreeElement,
  NavTreeFolder,
  NavTreeItem,
  NavTreeNavigateDetail,
} from '../../main/index.js';
import { demoI18nAdapter } from '../i18n.js';

export { NavTreeDemo };

// Tabler's icons (MIT), as CSS images.
const icon = (path: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'>${path}</svg>`,
    )
  }")`;

const ICONS = {
  home: icon(
    `<path d='M5 12H3l9-9l9 9h-2M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7'/><path d='M9 21v-6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6'/>`,
  ),
  users: icon(
    `<path d='M5 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.13a4 4 0 0 1 0 7.75M21 21v-2a4 4 0 0 0-3-3.85'/>`,
  ),
  clock: icon(`<path d='M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l3 3'/>`),
  folder: icon(`<path d='M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2'/>`),
  file: icon(
    `<path d='M14 3v4a1 1 0 0 0 1 1h4'/><path d='M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2'/>`,
  ),
  settings: icon(`<path d='M4 6h16M4 12h16M4 18h16'/>`),
};

const ITEMS: readonly NavTreeItem[] = [
  { id: 'home', label: 'Home', href: '#nav-home', icon: ICONS.home, description: 'The start page' },
  { id: 'employees', label: 'Employees', href: '#nav-employees', icon: ICONS.users, group: 'People' },
  {
    id: 'time',
    label: 'Time tracking',
    href: '#nav-time',
    icon: ICONS.clock,
    group: 'People',
    badge: { text: '3', tone: 'info', label: '3 open requests' },
  },
  { id: 'openings', label: 'Openings', href: '#nav-openings', icon: ICONS.file, group: 'People', folder: 'Recruiting' },
  {
    id: 'candidates',
    label: 'Candidates',
    href: '#nav-candidates',
    icon: ICONS.users,
    group: 'People',
    folder: 'Recruiting',
    badge: { text: 'New', tone: 'success' },
  },
  { id: 'files', label: 'Files', href: '#nav-files', icon: ICONS.folder, group: 'Administration' },
  { id: 'users', label: 'Users', href: '#nav-users', icon: ICONS.users, group: 'Administration', folder: 'Access' },
  {
    id: 'roles',
    label: 'Roles',
    href: '#nav-roles',
    icon: ICONS.settings,
    group: 'Administration',
    folder: 'Access',
    badge: { tone: 'danger', label: 'Needs attention' },
  },
  {
    id: 'audit',
    label: 'Audit log with a rather long name',
    href: '#nav-audit',
    icon: ICONS.file,
    group: 'Administration',
    folder: 'Access',
  },
];

const HTML = /* html */ `
  <p class="ui-note">
    <code>&lt;ui-nav-tree&gt;</code>: groups, folders and their items. A click fires <code>navigate</code>,
    which a router cancels (here a made-up one: the item becomes the active one). The arrow keys move through it.
  </p>
  <form class="ui-toolbar ui-demo__settings" data-switches>
    <ui-select-field class="ui-demo__setting" name="groupDisplay" label="group-display" value="sections" required>
      <ui-option>sections</ui-option><ui-option>select</ui-option>
    </ui-select-field>
    <ui-select-field class="ui-demo__setting" name="density" label="density" value="normal" required>
      <ui-option>normal</ui-option><ui-option>compact</ui-option><ui-option>comfortable</ui-option>
    </ui-select-field>
    <ui-switch name="collapsible" label="collapsible-groups"></ui-switch>
    <ui-switch name="marked" label="marked"></ui-switch>
    <ui-switch name="menus" label="menus" checked></ui-switch>
    <ui-switch name="headline" label="headline" checked></ui-switch>
    <ui-switch name="slots" label="top and bottom" checked></ui-switch>
    <ui-switch name="dark" label="dark"></ui-switch>
  </form>
  <ui-app-root>
    <nav class="nav-tree-demo__sidebar" aria-label="Demo">
      <ui-nav-tree active="employees"></ui-nav-tree>
    </nav>
  </app-root>
  <output class="ui-result" data-result>Nothing happened yet</output>
`;

const SLOTS = /* html */ `
  <em slot="top">Human resources</em>
  <a slot="bottom" href="#nav-tree">Help</a>
`;

// The headline's icon: Tabler's `building` (MIT), drawn in the color the tree gives it.
const HEADLINE_ICON = /* html */ `
  <svg slot="headline-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M3 21h18M9 8h1M9 12h1M9 16h1M14 8h1M14 12h1M14 16h1M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16" />
  </svg>
`;

// The demo of the nav tree, as a light DOM custom element without attributes, so a page can show it alone or together
// with the demos of other components. Exported and not registered: the page registers it under a tag name of its
// choice.
class NavTreeDemo extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (this.#rendered) {
      return;
    }

    this.#rendered = true;
    this.classList.add('ui-stack');
    this.innerHTML = HTML;

    const provider = this.querySelector<AppRootElement>('ui-app-root')!;
    const switches = this.querySelector<HTMLFormElement>('[data-switches]')!;
    const sidebar = this.querySelector<HTMLElement>('.nav-tree-demo__sidebar')!;
    const tree = this.querySelector<NavTreeElement>('ui-nav-tree')!;
    const result = this.querySelector<HTMLOutputElement>('[data-result]')!;
    const log = (text: string) => {
      result.textContent = text;
    };

    const menuOf = (label: string): readonly MenuEntry[] => [
      { label: 'Open in new tab', onSelect: () => log(`Open in new tab: ${label}`) },
      { label: 'Add to favorites', onSelect: () => log(`Add to favorites: ${label}`) },
      { items: [{ label: 'Copy link', shortcut: 'Ctrl+L', onSelect: () => log(`Copy link: ${label}`) }] },
    ];

    provider.i18n = demoI18nAdapter;

    const apply = (): void => {
      const data = new FormData(switches);
      const menus = data.has('menus');

      const folders: readonly NavTreeFolder[] = [
        { name: 'Recruiting', group: 'People', icon: ICONS.folder, ...(menus ? { menu: menuOf('Recruiting') } : {}) },
        { name: 'Access', group: 'Administration', ...(menus ? { menu: menuOf('Access') } : {}) },
      ];

      tree.items = ITEMS.map((item) => (menus ? { ...item, menu: menuOf(item.label) } : item));
      tree.folders = folders;
      tree.groupDisplay = data.get('groupDisplay') === 'select' ? 'select' : 'sections';
      tree.density = data.get('density') as NavTreeElement['density'];
      tree.collapsibleGroups = data.has('collapsible');
      tree.marked = data.has('marked') ? ['time', 'files'] : [];
      tree.headline = data.has('headline') ? 'Back Office' : '';
      tree.innerHTML = (data.has('headline') ? HEADLINE_ICON : '') + (data.has('slots') ? SLOTS : '');
      sidebar.toggleAttribute('data-dark', data.has('dark'));
    };

    switches.addEventListener('change', apply);

    tree.addEventListener('navigate', (event) => {
      const { id, href } = (event as CustomEvent<NavTreeNavigateDetail>).detail;

      event.preventDefault();
      tree.active = id;
      log(`navigate: ${id} (${href})`);
    });
    apply();
  }
}
