import type {
  AppRootElement,
  MenuEntry,
  NavTreeElement,
  NavTreeFolder,
  NavTreeNavigateDetail,
} from '../../main/index.js';
import { demoI18nAdapter } from '../i18n.js';
import { HEADLINE_ICON, ICONS, ITEMS } from './data.js';

export { NavTreeDemo };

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
      tree.headlineIcon = data.has('headline') ? HEADLINE_ICON : '';
      tree.innerHTML = data.has('slots') ? SLOTS : '';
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
