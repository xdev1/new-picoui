import type { NavTreeBadge } from '../../api/elements/nav-tree/nav-tree-element.js';
import type * as api from '../../api/elements/tree-view/tree-view-element.js';
import type { TreeViewNode, TreeViewSelectDetail } from '../../api/elements/tree-view/tree-view-element.js';
import { ContextMenuElement } from '../context-menu/context-menu-element.js';
import { navTreeBadgeCss } from '../nav-tree/styles.js';
import { iconElementOf } from '../shared/app-content.js';
import { component, createHost } from '../shared/component.js';
import { elementOf } from '../shared/elements.js';
import { createRegistry } from '../shared/registry.js';
import { themedStyles } from '../shared/stylesheet.js';

export { TreeViewElement };

const contextMenuTag = createRegistry('tree-view-context-menu', () => class extends ContextMenuElement {});

// A node is a row (its chevron, its icon, its label), with the list of its children below it, indented. The chevron
// is Tabler's `chevron-right` (MIT), turned while the node is expanded.
const treeViewCss = /* css */ `
  :host {
    display: block;
    color: var(--ui-text-color);
    font-size: var(--ui-large-font-size);
    font-family: var(--ui-font-family);
    -webkit-user-select: none;
    user-select: none;
  }

  :host([hidden]),
  [hidden] {
    display: none;
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  [role='group'] {
    padding-inline-start: 0.875em;
  }

  [role='treeitem'] {
    outline: none;
  }

  .row {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.25em;
    min-height: 1.9em;
    padding: 0.125em 0.5em 0.125em 0.125em;
    border-radius: var(--ui-border-radius);
    cursor: pointer;
  }

  .row:hover {
    background: var(--ui-hover-background-color);
  }

  [role='treeitem']:focus-visible > .row {
    outline: 2px solid var(--ui-accent-color);
    outline-offset: -2px;
  }

  [aria-selected='true'] > .row {
    background: color-mix(in srgb, var(--ui-accent-color) 11%, transparent);
    color: var(--ui-accent-color);
    font-weight: 600;
  }

  [aria-disabled='true'] > .row {
    color: var(--ui-muted-text-color);
    cursor: not-allowed;
  }

  [aria-disabled='true'] > .row:hover {
    background: none;
  }

  /* The chevron: an expander, in its place also on a leaf (hidden there), so the labels of a level line up. */
  .toggle {
    flex: none;
    width: 1.25em;
    height: 1.25em;
    border-radius: var(--ui-border-radius);
    background: var(--ui-muted-text-color);
    cursor: pointer;
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M9 6l6 6l-6 6'/%3E%3C/svg%3E")
      center / 0.8em no-repeat;
    transition: rotate 120ms;
  }

  [aria-expanded='true'] > .row > .toggle {
    rotate: 90deg;
  }

  [role='treeitem']:not([aria-expanded]) > .row > .toggle {
    visibility: hidden;
  }

  /* A node's icon, in its row's text color. */
  .icon {
    flex: none;
    width: 1.05em;
    height: 1.05em;
    margin: 0.1em;
    opacity: 0.75;
  }

  [aria-selected='true'] > .row > .icon {
    opacity: 1;
  }

  .label {
    font-size: var(--ui-font-size);
    min-width: 0;
    margin-inline-start: 0.125em;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  /* A node's badge, the nav tree's: at the end of its row. */
  ${navTreeBadgeCss}
`;

// A node's badge as the nav tree shows one: `neutral` without a text shows nothing; with a `label`, that is read in
// place of the visible badge.
function badgeElementsOf(badge: NavTreeBadge): HTMLElement[] {
  const tone = badge.tone ?? 'neutral';
  const text = badge.text ?? '';
  const elements: HTMLElement[] = [];

  if (text !== '' || tone !== 'neutral') {
    const pill = elementOf('span', 'badge');

    pill.dataset['tone'] = tone;
    pill.textContent = text;

    if (text === '') {
      pill.dataset['dot'] = '';
    }

    if (badge.label !== undefined || text === '') {
      pill.setAttribute('aria-hidden', 'true');
    }

    elements.push(pill);
  }

  if (badge.label !== undefined) {
    const label = elementOf('span', 'badge-label');

    label.textContent = badge.label;
    elements.push(label);
  }

  return elements;
}

const treeViewStyles = themedStyles(treeViewCss);

/**
 * A tree of nodes of any depth (`nodes`), one of them selected (`selected`): folders, categories, an outline. A click
 * on a node (or Enter or Space) selects it and fires `select` (canceled: not selected); a click on the selected node
 * expands or collapses it, like its chevron. The element keeps which nodes are expanded (`expanded`), and expands the
 * path to the selected node whenever that one or the nodes change; a change by the user fires `toggle`. A node
 * with a `menu` has it as its context menu.
 *
 * The keyboard is a tree's (one tab stop): the arrows up and down move through the visible nodes, right expands a
 * node or moves to its first child, left collapses it or moves to its parent, Home and End to the first and the last.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-tree-view label="Folders" selected="logos"></app-tree-view>
 * ```
 * ```ts
 * tree.nodes = [{ id: 'marketing', label: 'Marketing', children: [{ id: 'logos', label: 'Logos' }] }];
 * tree.addEventListener('select', (event) => open(event.detail.id));
 * ```
 */
class TreeViewElement extends component({
  props: {
    nodes: {
      type: Array,
      default: [] as readonly TreeViewNode[],
    },
    selected: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    expanded: {
      type: Array,
      default: [] as readonly string[],
      normalize: (ids) => [...new Set(ids.map(String))],
    },
    label: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
  },
  styles: treeViewStyles,
  events: {
    select: {
      type: CustomEvent<TreeViewSelectDetail>,
    },
    toggle: {
      type: Event,
    },
  },
}) implements api.TreeViewElement {
  readonly #host = createHost(this);

  readonly #tree: HTMLUListElement;

  // The context menu around the tree: its items are those of the node it is asked for.
  readonly #menu: ContextMenuElement;

  // The selected node and the nodes the path to it was expanded for.
  #revealed: readonly unknown[] = [];

  // The node with the tab stop: the last one focused, else the selected one, else the first.
  #current = '';

  constructor() {
    super();

    // The host made the shadow root for the stylesheet.
    const root = this.shadowRoot!;

    this.#tree = document.createElement('ul');
    this.#tree.setAttribute('role', 'tree');
    this.#tree.setAttribute('part', 'tree');
    this.#tree.addEventListener('click', (event) => this.#onClick(event));
    this.#tree.addEventListener('keydown', (event) => this.#onKeyDown(event));
    this.#tree.addEventListener('focusin', (event) => this.#onFocusIn(event));

    // Before the context menu's own listeners (it is around the tree): the menu of the node that is meant.
    this.#tree.addEventListener('contextmenu', (event) => this.#prepareMenu(event));

    this.#tree.addEventListener('keydown', (event) => {
      if (event.key === 'F10' && event.shiftKey) {
        this.#prepareMenu(event);
      }
    });

    this.#menu = document.createElement(contextMenuTag()) as ContextMenuElement;
    this.#menu.append(this.#tree);
    root.append(this.#menu);
    this.#host.addController({ hostUpdate: () => this.#render() });
  }

  // The nodes above a node, from the top; `undefined` for an unknown node.
  #pathTo(id: string, nodes = this.nodes, path: readonly string[] = []): readonly string[] | undefined {
    for (const node of nodes) {
      if (node.id === id) {
        return path;
      }

      const below = this.#pathTo(id, node.children ?? [], [...path, node.id]);

      if (below !== undefined) {
        return below;
      }
    }

    return undefined;
  }

  // Expands the nodes above the selected node, so it shows, whenever it or the nodes changed.
  #reveal(): void {
    const revealed = [this.selected, this.nodes];

    if (revealed.every((each, index) => each === this.#revealed[index])) {
      return;
    }

    this.#revealed = revealed;

    const path = this.#pathTo(this.selected) ?? [];

    if (path.some((id) => !this.expanded.includes(id))) {
      this.expanded = [...this.expanded, ...path];
    }
  }

  #find(id: string, nodes = this.nodes): TreeViewNode | undefined {
    for (const node of nodes) {
      const found = node.id === id ? node : this.#find(id, node.children ?? []);

      if (found !== undefined) {
        return found;
      }
    }

    return undefined;
  }

  // The nodes that show, in their order: a node's children only while it is expanded.
  #visible(nodes = this.nodes): TreeViewNode[] {
    return nodes.flatMap((node) => [
      node,
      ...(this.expanded.includes(node.id) ? this.#visible(node.children ?? []) : []),
    ]);
  }

  #item(id: string): HTMLLIElement | undefined {
    return [...this.#tree.querySelectorAll<HTMLLIElement>('[role="treeitem"]')].find((item) =>
      item.dataset['id'] === id
    );
  }

  #render(): void {
    this.#reveal();

    const visible = this.#visible();
    const selected = this.selected;
    const focused = this.shadowRoot!.activeElement !== null;

    // The tab stop: a node that shows.
    if (!visible.some((node) => node.id === this.#current)) {
      this.#current = (visible.find((node) => node.id === selected) ?? visible[0])?.id ?? '';
    }

    if (this.label === '') {
      this.#tree.removeAttribute('aria-label');
    } else {
      this.#tree.setAttribute('aria-label', this.label);
    }

    this.#tree.replaceChildren(...this.#items(this.nodes, 1, selected));

    if (focused) {
      this.#item(this.#current)?.focus();
    }
  }

  #items(nodes: readonly TreeViewNode[], level: number, selected: string): HTMLLIElement[] {
    return nodes.map((node) => {
      const children = node.children ?? [];
      const expanded = this.expanded.includes(node.id);
      const toggle = elementOf('span', 'toggle');
      const label = elementOf('span', 'label');
      const row = elementOf('div', 'row', toggle);
      const item = document.createElement('li');

      toggle.setAttribute('aria-hidden', 'true');
      label.textContent = node.label;

      if (node.icon !== undefined) {
        row.append(
          iconElementOf(node.icon, 'icon', {
            previous: this.#item(node.id)?.querySelector(':scope > .row > .icon') ?? undefined,
          }),
        );
      }

      row.append(label, ...(node.badge === undefined ? [] : badgeElementsOf(node.badge)));
      item.append(row);
      item.setAttribute('role', 'treeitem');
      item.setAttribute('aria-level', String(level));
      item.setAttribute('aria-selected', String(node.id === selected));
      item.dataset['id'] = node.id;
      item.tabIndex = node.id === this.#current ? 0 : -1;

      if (node.disabled === true) {
        item.setAttribute('aria-disabled', 'true');
      }

      if (children.length > 0) {
        item.setAttribute('aria-expanded', String(expanded));

        if (expanded) {
          const group = document.createElement('ul');

          group.setAttribute('role', 'group');
          group.append(...this.#items(children, level + 1, selected));
          item.append(group);
        }
      }

      return item;
    });
  }

  // Expands or collapses a node by the user.
  #toggle(node: TreeViewNode, expand = !this.expanded.includes(node.id)): void {
    if ((node.children ?? []).length === 0 || expand === this.expanded.includes(node.id)) {
      return;
    }

    this.expanded = expand ? [...this.expanded, node.id] : this.expanded.filter((id) => id !== node.id);
    this.dispatchEvent(new Event('toggle', { bubbles: true, composed: true }));
  }

  // The user chose a node: the selected one expands or collapses, another one is selected unless the app cancels it.
  #choose(node: TreeViewNode): void {
    if (node.disabled === true) {
      return;
    }

    if (node.id === this.selected) {
      this.#toggle(node);

      return;
    }

    const detail: TreeViewSelectDetail = { id: node.id };

    if (this.dispatchEvent(new CustomEvent('select', { detail, bubbles: true, composed: true, cancelable: true }))) {
      this.selected = node.id;
    }
  }

  #nodeOf(target: EventTarget | null): TreeViewNode | undefined {
    const id = target instanceof Element ? target.closest<HTMLElement>('[role="treeitem"]')?.dataset['id'] : undefined;

    return id === undefined ? undefined : this.#find(id);
  }

  // A node's menu as the context menu's items; a node without one (or no node): none, so the browser's own menu.
  #prepareMenu(event: Event): void {
    const node = this.#nodeOf(event.target);

    this.#menu.items = node?.menu ?? [];

    if (node !== undefined && this.#menu.items.length > 0) {
      this.#item(node.id)?.focus();
    }
  }

  #onClick(event: MouseEvent): void {
    const node = this.#nodeOf(event.target);

    if (node === undefined) {
      return;
    }

    this.#current = node.id;

    if (event.target instanceof Element && event.target.matches('.toggle')) {
      this.#toggle(node);
    } else {
      this.#choose(node);
    }

    this.#item(node.id)?.focus();
  }

  #onFocusIn(event: FocusEvent): void {
    const node = this.#nodeOf(event.target);

    if (node !== undefined && node.id !== this.#current) {
      this.#item(this.#current)?.setAttribute('tabindex', '-1');
      this.#current = node.id;
      this.#item(node.id)?.setAttribute('tabindex', '0');
    }
  }

  #focus(node: TreeViewNode | undefined): void {
    if (node !== undefined) {
      this.#item(node.id)?.focus();
    }
  }

  #onKeyDown(event: KeyboardEvent): void {
    const node = this.#nodeOf(event.target);

    if (node === undefined || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const visible = this.#visible();
    const index = visible.indexOf(node);
    const children = node.children ?? [];
    const expanded = this.expanded.includes(node.id);

    switch (event.key) {
      case 'ArrowDown':
        this.#focus(visible[index + 1]);
        break;
      case 'ArrowUp':
        this.#focus(visible[index - 1]);
        break;
      case 'Home':
        this.#focus(visible[0]);
        break;
      case 'End':
        this.#focus(visible.at(-1));
        break;
      case 'ArrowRight':
        if (expanded) {
          this.#focus(children[0]);
        } else {
          this.#toggle(node, true);
        }

        break;
      case 'ArrowLeft':
        if (expanded && children.length > 0) {
          this.#toggle(node, false);
        } else {
          this.#focus(this.#find(this.#pathTo(node.id)?.at(-1) ?? ''));
        }

        break;
      case 'Enter':
      case ' ':
        this.#choose(node);
        break;
      default:
        return;
    }

    event.preventDefault();
  }
}
