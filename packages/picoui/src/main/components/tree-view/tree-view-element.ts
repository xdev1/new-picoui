import type { UiTheme } from '../../api/theme.js';
import type { TreeViewNode, TreeViewSelectDetail } from '../../api/tree-view.js';
import { elementOf } from '../shared/elements.js';
import { themedStyleSheet } from '../shared/stylesheet.js';
import { UiConfigLink } from '../shared/ui-config.js';

export { TreeViewElement };

// A node is a row (its chevron, its icon, its label), with the list of its children below it, indented. The chevron
// is Tabler's `chevron-right` (MIT), turned while the node is expanded.
const TREE_VIEW_CSS = /* css */ `
  :host {
    display: block;
    color: var(--param-text-color);
    font-size: var(--param-font-size);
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
    padding-inline-start: 0.875rem;
  }

  [role='treeitem'] {
    outline: none;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    min-height: 1.9rem;
    padding: 0.125rem 0.5rem 0.125rem 0.125rem;
    border-radius: var(--param-border-radius);
    cursor: pointer;
  }

  .row:hover {
    background: var(--param-hover-background-color);
  }

  [role='treeitem']:focus-visible > .row {
    outline: 2px solid var(--param-accent-color);
    outline-offset: -2px;
  }

  [aria-selected='true'] > .row {
    background: color-mix(in srgb, var(--param-accent-color) 11%, transparent);
    color: var(--param-accent-color);
    font-weight: 600;
  }

  [aria-disabled='true'] > .row {
    color: var(--param-muted-text-color);
    cursor: not-allowed;
  }

  [aria-disabled='true'] > .row:hover {
    background: none;
  }

  /* The chevron: an expander, in its place also on a leaf (hidden there), so the labels of a level line up. */
  .toggle {
    flex: none;
    width: 1.25rem;
    height: 1.25rem;
    border-radius: var(--param-border-radius);
    background: var(--param-muted-text-color);
    cursor: pointer;
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M9 6l6 6l-6 6'/%3E%3C/svg%3E")
      center / 0.9em no-repeat;
    transition: rotate 120ms;
  }

  [aria-expanded='true'] > .row > .toggle {
    rotate: 90deg;
  }

  [role='treeitem']:not([aria-expanded]) > .row > .toggle {
    visibility: hidden;
  }

  /* A node's icon: the app's CSS image as a mask in its row's text color. */
  .icon {
    flex: none;
    width: 1.25rem;
    height: 1.25rem;
    background: currentColor;
    mask: center / 1.2em no-repeat;
    opacity: 0.75;
  }

  [aria-selected='true'] > .row > .icon {
    opacity: 1;
  }

  .label {
    min-width: 0;
    margin-inline-start: 0.125rem;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
`;

function treeViewStyleSheet(theme: UiTheme): CSSStyleSheet {
  return themedStyleSheet(TREE_VIEW_CSS, theme);
}

/**
 * A tree of nodes of any depth (`nodes`), one of them selected (`selected`): folders, categories, an outline. A click
 * on a node (or Enter or Space) selects it and fires `select` (canceled: not selected); a click on the selected node
 * expands or collapses it, like its chevron. The element keeps which nodes are expanded (`expanded`), and expands the
 * path to the selected node whenever that one or the nodes change; a change by the user fires `toggle`.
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
 *
 * @fires select - The user chose a node (`detail.id`); cancelable.
 * @fires toggle - The user expanded or collapsed a node; `expanded` has the new list.
 * @csspart tree - The list of the top nodes.
 * @customElement
 */
class TreeViewElement extends HTMLElement {
  static readonly observedAttributes = ['selected', 'label'];

  readonly #link: UiConfigLink;

  readonly #tree: HTMLUListElement;

  #nodes: readonly TreeViewNode[] = [];

  readonly #expanded = new Set<string>();

  // The node with the tab stop: the last one focused, else the selected one, else the first.
  #current = '';

  constructor() {
    super();

    this.#link = new UiConfigLink({ config: () => this.#applyTheme(), texts: () => {} });

    const root = this.attachShadow({ mode: 'open' });

    root.adoptedStyleSheets = [treeViewStyleSheet(this.#link.theme)];
    this.#tree = document.createElement('ul');
    this.#tree.setAttribute('role', 'tree');
    this.#tree.setAttribute('part', 'tree');
    this.#tree.addEventListener('click', (event) => this.#onClick(event));
    this.#tree.addEventListener('keydown', (event) => this.#onKeyDown(event));
    this.#tree.addEventListener('focusin', (event) => this.#onFocusIn(event));
    root.append(this.#tree);
    this.#render();
  }

  /** The tree's nodes; `[]` (the default): an empty tree. */
  get nodes(): readonly TreeViewNode[] {
    return this.#nodes;
  }

  set nodes(value: readonly TreeViewNode[]) {
    this.#nodes = value;
    this.#reveal(this.selected);
    this.#render();
  }

  /** The selected node's id; `''` (the default): none. */
  get selected(): string {
    return this.getAttribute('selected') ?? '';
  }

  set selected(value: string) {
    this.setAttribute('selected', value);
  }

  /** The ids of the expanded nodes. Set: exactly these (`[]` collapses all). */
  get expanded(): readonly string[] {
    return [...this.#expanded];
  }

  set expanded(value: readonly string[]) {
    this.#expanded.clear();

    for (const id of value) {
      this.#expanded.add(id);
    }

    this.#render();
  }

  /** The tree's name for assistive tech, e.g. `'Folders'`; `''` (the default): none. */
  get label(): string {
    return this.getAttribute('label') ?? '';
  }

  set label(value: string) {
    this.setAttribute('label', value);
  }

  connectedCallback(): void {
    this.#link.connect(this);
    this.#upgradeProperty('nodes');
    this.#upgradeProperty('expanded');
  }

  disconnectedCallback(): void {
    this.#link.disconnect();
  }

  attributeChangedCallback(name: string): void {
    if (name === 'selected') {
      this.#reveal(this.selected);
    }

    this.#render();
  }

  // A property set before the element was upgraded is an own property of the instance that hides our accessor.
  #upgradeProperty(name: 'nodes' | 'expanded'): void {
    if (Object.hasOwn(this, name)) {
      const value = this[name];

      Reflect.deleteProperty(this, name);
      Reflect.set(this, name, value);
    }
  }

  // The nodes above a node, from the top; `undefined` for an unknown node.
  #pathTo(id: string, nodes = this.#nodes, path: readonly string[] = []): readonly string[] | undefined {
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

  // Expands the nodes above a node, so it shows.
  #reveal(id: string): void {
    for (const above of this.#pathTo(id) ?? []) {
      this.#expanded.add(above);
    }
  }

  #find(id: string, nodes = this.#nodes): TreeViewNode | undefined {
    for (const node of nodes) {
      const found = node.id === id ? node : this.#find(id, node.children ?? []);

      if (found !== undefined) {
        return found;
      }
    }

    return undefined;
  }

  // The nodes that show, in their order: a node's children only while it is expanded.
  #visible(nodes = this.#nodes): TreeViewNode[] {
    return nodes.flatMap((node) => [
      node,
      ...(this.#expanded.has(node.id) ? this.#visible(node.children ?? []) : []),
    ]);
  }

  #item(id: string): HTMLLIElement | undefined {
    return [...this.#tree.querySelectorAll<HTMLLIElement>('[role="treeitem"]')].find((item) =>
      item.dataset['id'] === id
    );
  }

  #render(): void {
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

    this.#tree.replaceChildren(...this.#items(this.#nodes, 1, selected));

    if (focused) {
      this.#item(this.#current)?.focus();
    }
  }

  #items(nodes: readonly TreeViewNode[], level: number, selected: string): HTMLLIElement[] {
    return nodes.map((node) => {
      const children = node.children ?? [];
      const expanded = this.#expanded.has(node.id);
      const toggle = elementOf('span', 'toggle');
      const label = elementOf('span', 'label');
      const row = elementOf('div', 'row', toggle);
      const item = document.createElement('li');

      toggle.setAttribute('aria-hidden', 'true');
      label.textContent = node.label;

      if (node.icon !== undefined) {
        const icon = elementOf('span', 'icon');

        icon.style.maskImage = node.icon;
        icon.setAttribute('aria-hidden', 'true');
        row.append(icon);
      }

      row.append(label);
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
  #toggle(node: TreeViewNode, expand = !this.#expanded.has(node.id)): void {
    if ((node.children ?? []).length === 0 || expand === this.#expanded.has(node.id)) {
      return;
    }

    if (expand) {
      this.#expanded.add(node.id);
    } else {
      this.#expanded.delete(node.id);
    }

    this.#render();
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
    const expanded = this.#expanded.has(node.id);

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

  #applyTheme(): void {
    this.shadowRoot!.adoptedStyleSheets = [treeViewStyleSheet(this.#link.theme)];
  }
}
