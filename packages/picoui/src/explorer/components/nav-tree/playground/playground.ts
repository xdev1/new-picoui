import type { NavTreeElement, NavTreeItem } from '../../../../main/index.js';
import '../../../../main/ui/index.js';

import { icons } from '../../../icons.js';
import type { PlaygroundFlag, PlaygroundSetting, PlaygroundState } from '../../../playground/controls.js';
import { createControls, partOf } from '../../../playground/controls.js';
import { navFolders, navItems } from '../data.js';
import './playground.css';

export { NavTreePlayground as PagePlayground };

// The element's settings with a set of values: the attribute, its values and the one the playground starts with.
const settings: readonly PlaygroundSetting[] = [
  { name: 'density', values: ['compact', 'normal', 'comfortable'], start: 'normal' },
  { name: 'selection-appearance', values: ['accent', 'neutral'], start: 'accent' },
  { name: 'group-display', values: ['sections', 'select'], start: 'sections' },
];

// Its boolean attributes, what its items have, and the sidebar around it.
const flags: readonly PlaygroundFlag[] = [
  { name: 'collapsible-groups' },
  { name: 'collapsed-folders' },
  { name: 'headline', label: 'Headline', on: true },
  { name: 'badges', label: 'Badges', on: true },
  { name: 'menus', label: 'Menus of the items' },
  { name: 'marked', label: 'Marked items' },
  { name: 'dark', label: 'Dark sidebar' },
  { name: 'limited-height', label: 'Limited height', on: true },
];

const markup = /* html */ `
  <nav class="nav-tree-playground__sidebar" data-part="sidebar">
    <ui-nav-tree active="home" data-part="tree"></ui-nav-tree>
  </nav>
  <p class="nav-tree-playground__chosen">Navigated to: <output data-part="chosen">nothing yet</output></p>
`;

// An item's menu, when the playground gives its items one.
const itemMenu = [{ label: 'Open in a new window' }, { label: 'Pin to the top' }];

// The playground of the page "Nav tree": a sidebar with the tree of a made-up app, and above it a control per
// attribute, what the items have and the sidebar's look. A choice is canceled and made the active item.
// A light DOM element, exported and not registered: the explorer registers it.
class NavTreePlayground extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (!this.#rendered) {
      this.#rendered = true;
      this.#render();
    }
  }

  #render(): void {
    this.innerHTML = markup;

    const sidebar = partOf<HTMLElement>(this, 'sidebar');
    const tree = partOf<NavTreeElement>(this, 'tree');
    const chosen = partOf<HTMLOutputElement>(this, 'chosen');

    tree.folders = navFolders;
    sidebar.before(createControls({ settings, flags, onChange: (state) => apply(sidebar, tree, state) }));

    tree.addEventListener('navigate', (event) => {
      event.preventDefault();
      tree.active = event.detail.id;
      chosen.value = event.detail.href;
    });
  }
}

function apply(sidebar: HTMLElement, tree: NavTreeElement, state: PlaygroundState): void {
  for (const setting of settings) {
    tree.setAttribute(setting.name, state.setting(setting.name));
  }

  tree.collapsibleGroups = state.flag('collapsible-groups');
  tree.collapsedFolders = state.flag('collapsed-folders');
  tree.headline = state.flag('headline') ? 'Back Office' : '';
  tree.headlineIcon = state.flag('headline') ? icons.home : '';
  tree.items = navItems.map((item): NavTreeItem => {
    const { badge, ...rest } = item;

    return {
      ...rest,
      ...(state.flag('badges') && badge !== undefined ? { badge } : {}),
      ...(state.flag('menus') ? { menu: itemMenu } : {}),
    };
  });
  tree.marked = state.flag('marked') ? ['time', 'employees'] : [];
  sidebar.toggleAttribute('data-dark', state.flag('dark'));
  sidebar.toggleAttribute('data-limited', state.flag('limited-height'));
}
