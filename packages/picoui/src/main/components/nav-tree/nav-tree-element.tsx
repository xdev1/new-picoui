/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type {
  MenuEntry,
  NavTreeDensity,
  NavTreeFolder,
  NavTreeGroupDisplay,
  NavTreeItem,
  NavTreeNavigateDetail,
} from '../../index.js';
import { ContextMenuElement } from '../context-menu/context-menu-element.js';
import { MenuButtonElement } from '../menu-button/menu-button-element.js';
import { SelectFieldElement } from '../select-field/select-field-element.js';
import { checkedValue, enumAttribute } from '../shared/attributes.js';
import { isFilled } from '../shared/elements.js';
import { createRegistry } from '../shared/registry.js';
import { createLocalizer } from '../shared/texts.js';
import { UiConfigLink } from '../shared/ui-config.js';
import { constant } from '../shared/utils.js';
import type { VElement } from '../shared/vdom/types.js';
import { h, render } from '../shared/vdom/vdom.js';
import type { NavGroup } from './groups.js';
import { foldersOf, groupsOf } from './groups.js';
import { badgeOf, iconOf } from './parts.js';
import { navTreeStyleSheet } from './styles.js';

export { NavTreeElement };

const GROUP_DISPLAYS = constant(['sections', 'select'] as const);
const DENSITIES = constant(['compact', 'normal', 'comfortable'] as const);

// Above this many items, collapsible groups start closed (but the active item's and the one without a name).
const MANY = 30;

// The group select's value of a group: never empty (the group without a name), which the field takes as no value.
const GROUP_VALUE_PREFIX = 'group:';

const menuButtonTag = createRegistry('nav-tree-menu-button', () => class extends MenuButtonElement {});
const contextMenuTag = createRegistry('nav-tree-context-menu', () => class extends ContextMenuElement {});
const selectFieldTag = createRegistry('nav-tree-select-field', () => class extends SelectFieldElement {});

const hasEntries = (menu: readonly MenuEntry[] | undefined): menu is readonly MenuEntry[] =>
  menu !== undefined && menu.length > 0;

// The items of a group or a folder, sliding open and closed; closed, not reachable and hidden from assistive tech.
const collapse = (open: boolean, content: VElement) => (
  <div class="collapse" data-open={open ? '' : undefined} inert={!open} aria-hidden={open ? 'false' : 'true'}>
    <div class="collapse-inner">{content}</div>
  </div>
);

/**
 * A navigation tree (a sidebar's middle part): the groups as headings, the folders (collapsible, with an icon and a
 * count, their items along a guide line), the items as buttons (icon, label, the active one marked). No landmark of its
 * own: the app wraps it in a `<nav>`.
 *
 * A click on an item fires the cancelable `navigate` (`NavTreeNavigateDetail`, bubbling, composed): a router cancels
 * it and navigates itself; else the tree opens the item's `href` by script. The items are buttons, not links: the
 * browser shows no URL in its status line for them.
 *
 * With a height from the app (a flex item, or `height`), only the list scrolls; without one, the tree is as tall as
 * its content.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <nav><app-nav-tree active="employees"></app-nav-tree></nav>
 * ```
 *
 * @slot top - Fixed above the list, below the headline (e.g. a filter).
 * @slot bottom - Fixed below the list (e.g. links, a user row).
 * @customElement
 */
class NavTreeElement extends HTMLElement {
  static readonly observedAttributes = [
    'headline',
    'headline-icon',
    'active',
    'collapsible-groups',
    'group-display',
    'density',
  ];

  readonly #link: UiConfigLink;

  readonly #root: HTMLElement;

  #items: readonly NavTreeItem[] = [];

  #folders: readonly NavTreeFolder[] = [];

  #marked: readonly string[] = [];

  // What the user chose, while the element lives: the groups and folders opened or closed (by `group` and
  // `group/folder`), and the group shown with `group-display="select"` (else the active item's).
  #open: Record<string, boolean> = {};

  #chosen: string | undefined;

  #hasTop = false;

  #hasBottom = false;

  #scheduled = false;

  constructor() {
    super();

    this.#link = new UiConfigLink({
      config: () => {
        this.shadowRoot!.adoptedStyleSheets = [navTreeStyleSheet(this.#link.theme)];
        this.#render();
      },
      texts: () => this.#render(),
    });

    const root = this.attachShadow({ mode: 'open' });

    root.adoptedStyleSheets = [navTreeStyleSheet(this.#link.theme)];
    this.#root = document.createElement('div');
    this.#root.style.display = 'contents';
    root.append(this.#root);

    for (const property of ['items', 'folders', 'marked'] as const) {
      this.#upgradeProperty(property);
    }

    this.#render();
  }

  /** The items, in their order; the groups and folders in the order of their first item. */
  get items(): readonly NavTreeItem[] {
    return this.#items;
  }

  set items(value: readonly NavTreeItem[]) {
    this.#items = Object.freeze([...value]);
    this.#schedule();
  }

  /** The folders' icons and menus, by their name and group. */
  get folders(): readonly NavTreeFolder[] {
    return this.#folders;
  }

  set folders(value: readonly NavTreeFolder[]) {
    this.#folders = Object.freeze([...value]);
    this.#schedule();
  }

  /**
   * The headline on top (the attribute `headline`), with `headlineIcon` before it and a line between the fixed parts
   * on top and the list; `''` (the default): none of them.
   */
  get headline(): string {
    return this.getAttribute('headline') ?? '';
  }

  set headline(value: string) {
    this.setAttribute('headline', value);
  }

  /**
   * The icon before the headline (the attribute `headline-icon`): a CSS image (`url(…)` of an SVG), drawn as a mask
   * in the accent; `''` (the default): none.
   */
  get headlineIcon(): string {
    return this.getAttribute('headline-icon') ?? '';
  }

  set headlineIcon(value: string) {
    this.setAttribute('headline-icon', value);
  }

  /** The id of the active item (`aria-current="page"`); `''` (the default): none. */
  get active(): string {
    return this.getAttribute('active') ?? '';
  }

  set active(value: string) {
    this.setAttribute('active', value);
  }

  /** The ids of the items with a dot after their label (e.g. what is open). */
  get marked(): readonly string[] {
    return this.#marked;
  }

  set marked(value: readonly string[]) {
    this.#marked = Object.freeze([...value]);
    this.#schedule();
  }

  /**
   * The group headings are toggles with a count (the attribute `collapsible-groups`). Open by default: the active
   * item's group, the items without a group, and every group while there are at most 30 items.
   */
  get collapsibleGroups(): boolean {
    return this.hasAttribute('collapsible-groups');
  }

  set collapsibleGroups(value: boolean) {
    this.toggleAttribute('collapsible-groups', value);
  }

  /** The attribute `group-display` (`sections` by default). With `select`, the chosen group follows the active item. */
  get groupDisplay(): NavTreeGroupDisplay {
    return enumAttribute(this.getAttribute('group-display'), GROUP_DISPLAYS, 'sections');
  }

  set groupDisplay(value: NavTreeGroupDisplay) {
    this.setAttribute('group-display', checkedValue(value, GROUP_DISPLAYS, 'groupDisplay'));
  }

  /** The rows' height and the gaps: `compact`, `normal` (the default), `comfortable`. */
  get density(): NavTreeDensity {
    return enumAttribute(this.getAttribute('density'), DENSITIES, 'normal');
  }

  set density(value: NavTreeDensity) {
    this.setAttribute('density', checkedValue(value, DENSITIES, 'density'));
  }

  connectedCallback(): void {
    this.#link.connect(this);
  }

  disconnectedCallback(): void {
    this.#link.disconnect();
  }

  attributeChangedCallback(name: string): void {
    // A new active item in another group: the select shows its group.
    if (name === 'active') {
      const item = this.#items.find((each) => each.id === this.active);

      if (item !== undefined) {
        this.#chosen = item.group ?? '';
      }
    }

    this.#schedule();
  }

  // A property set before the element was upgraded is an own property of the instance that hides our accessor.
  #upgradeProperty(property: string): void {
    if (Object.hasOwn(this, property)) {
      const value: unknown = Reflect.get(this, property);

      Reflect.deleteProperty(this, property);
      Reflect.set(this, property, value);
    }
  }

  // One render for the changes of a task's step (several properties set in a row).
  #schedule(): void {
    if (!this.#scheduled) {
      this.#scheduled = true;
      queueMicrotask(() => {
        this.#scheduled = false;
        this.#render();
      });
    }
  }

  #setOpen(key: string, open: boolean): void {
    this.#open = { ...this.#open, [key]: open };
    this.#render();
  }

  // A click on an item (a button, not a link: no URL in the browser's status line) fires `navigate`; when nobody
  // canceled it, the item is opened by script.
  #go(item: NavTreeItem): void {
    const detail: NavTreeNavigateDetail = { id: item.id, href: item.href };

    if (this.dispatchEvent(new CustomEvent('navigate', { detail, bubbles: true, composed: true, cancelable: true }))) {
      window.location.assign(item.href);
    }
  }

  // The items and the toggles that are shown (not those of a closed group or folder), in their order.
  #targets(): HTMLElement[] {
    return [...this.#root.querySelectorAll<HTMLElement>('.item, .group-toggle, .folder-toggle')]
      .filter((target) => target.closest('[inert]') === null);
  }

  // Up and Down (Home, End) move between the items and the toggles. At an end the key is left alone (not prevented),
  // so a host can go on.
  #onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      this.#onSideKey(event);

      return;
    }

    const targets = this.#targets();
    const index = targets.indexOf(event.composedPath()[0] as HTMLElement);

    const next = ({
      ArrowDown: targets[index + 1],
      ArrowUp: targets[index - 1],
      Home: targets[0],
      End: targets.at(-1),
    } as Record<string, HTMLElement | undefined>)[event.key];

    if (index >= 0 && next !== undefined && next !== targets[index]) {
      event.preventDefault();
      next.focus();
    }
  }

  // Right and Left, as in a tree (the other way round in a right-to-left page): on a closed group or folder Right
  // opens it, Left goes to its parent's toggle; on an open one Right goes to its first item, Left closes it; on an
  // item Left goes to its group's or folder's toggle.
  #onSideKey(event: KeyboardEvent): void {
    const target = event.composedPath()[0];

    if (!(target instanceof HTMLElement) || !target.matches('.item, .group-toggle, .folder-toggle')) {
      return;
    }

    const inward = (event.key === 'ArrowRight') !== (getComputedStyle(this).direction === 'rtl');
    // The toggle of the group or folder around an element: the one of its box of items.
    const parentToggle = (element: HTMLElement) =>
      element.parentElement?.closest('[data-items]')?.querySelector<HTMLElement>('[data-toggle]');
    let next: HTMLElement | null | undefined;

    if (target.hasAttribute('data-toggle')) {
      const open = target.getAttribute('aria-expanded') === 'true';

      if (inward && !open) {
        target.click();
      } else if (inward) {
        next = target.closest('[data-items]')?.querySelector<HTMLElement>('.collapse .item, .collapse [data-toggle]');
      } else if (open) {
        target.click();
      } else {
        next = parentToggle(target.closest<HTMLElement>('[data-items]')!);
      }
    } else if (!inward) {
      next = parentToggle(target);
    } else {
      return;
    }

    event.preventDefault();
    next?.focus();
  }

  #onSlotChange(event: Event): void {
    const slot = event.target as HTMLSlotElement;

    if (slot.name === 'top') {
      this.#hasTop = isFilled(slot);
    } else {
      this.#hasBottom = isFilled(slot);
    }

    this.#render();
  }

  #render(): void {
    const text = createLocalizer(this.#link.i18n);
    const other = text('navTreeOther', null);
    const groups = groupsOf(this.#items);
    const activeGroup = this.#items.find((item) => item.id === this.active)?.group ?? '';
    const actionsFor = (label: string) => text('navTreeActionsFor', { label });
    let select: VElement | null = null;
    let tree: VElement;

    // One group at a time: the select on top, the chosen group's items below it (without its heading).
    if (this.groupDisplay === 'select' && groups.length > 1) {
      const chosen = groups.find((group) => group.name === this.#chosen) ?? groups[0]!;

      select = h(selectFieldTag(), {
        class: 'group-select',
        label: text('navTreeGroup', null),
        required: true,
        options: groups.map((group) => ({
          value: GROUP_VALUE_PREFIX + group.name,
          label: group.name === '' ? other : group.name,
        })),
        value: GROUP_VALUE_PREFIX + chosen.name,
        onchange: (event: Event) => {
          this.#chosen = (event.currentTarget as SelectFieldElement).value.slice(GROUP_VALUE_PREFIX.length);
          this.#render();
        },
      });

      tree = (
        <div class="tree">
          <section class="section">
            <ul class="list">{this.#groupRows(chosen, actionsFor)}</ul>
          </section>
        </div>
      );
    } else {
      tree = (
        <div class="tree">
          {groups.map((group) => {
            const label = group.name === '' ? (groups.length > 1 && this.collapsibleGroups ? other : '') : group.name;
            const list = <ul class="list">{this.#groupRows(group, actionsFor)}</ul>;

            if (!this.collapsibleGroups || label === '') {
              return (
                <section class="section" key={`section:${group.name}`}>
                  {label === '' ? <hr class="section-rule" /> : <h2 class="section-label">{label}</h2>}
                  {list}
                </section>
              );
            }

            const open = this.#open[group.name]
              ?? (this.#items.length <= MANY || group.name === activeGroup || group.name === '');

            return (
              <div class="group" key={`group:${group.name}`} data-items="">
                <button
                  type="button"
                  class="group-toggle"
                  data-toggle=""
                  aria-expanded={String(open)}
                  onclick={() => this.#setOpen(group.name, !open)}
                >
                  <span class="chevron" aria-hidden="true" />
                  <span class="group-name">{label}</span>
                  <span class="group-count">{group.items.length}</span>
                </button>
                {collapse(open, list)}
              </div>
            );
          })}
        </div>
      );
    }

    const { headline, headlineIcon } = this;

    render(
      <div class="layout" onkeydown={(event: KeyboardEvent) => this.#onKeyDown(event)}>
        <div class="head" data-headline={headline === '' ? undefined : ''}>
          <div class="headline" hidden={headline === ''}>
            {headlineIcon === ''
              ? null
              : <span class="headline-icon" style={`mask-image: ${headlineIcon}`} aria-hidden="true" />}
            <span class="headline-text">{headline}</span>
          </div>
          <div class="top" hidden={!this.#hasTop}>
            <slot name="top" onslotchange={(event: Event) => this.#onSlotChange(event)} />
          </div>
          {select}
        </div>
        <div class="scroll">{tree}</div>
        <div class="bottom" hidden={!this.#hasBottom}>
          <slot name="bottom" onslotchange={(event: Event) => this.#onSlotChange(event)} />
        </div>
      </div>,
      this.#root,
    );
  }

  // The rows of a group: its items without a folder, then each folder (collapsible, open by default) with its items.
  #groupRows(group: NavGroup<NavTreeItem>, actionsFor: (label: string) => string): VElement[] {
    const { loose, folders } = foldersOf(group.items);
    const itemRow = (item: NavTreeItem) => <li key={`item:${item.id}`}>{this.#item(item, actionsFor)}</li>;

    return [
      ...loose.map(itemRow),
      ...folders.map((folder) => {
        const key = `${group.name}/${folder.name}`;
        const open = this.#open[key] ?? true;

        const { icon, menu } = this.#folders.find((each) =>
          each.name === folder.name && (each.group ?? '') === group.name
        ) ?? {};

        const toggle = (
          <button
            type="button"
            class="folder-toggle"
            data-toggle=""
            aria-expanded={String(open)}
            onclick={() => this.#setOpen(key, !open)}
          >
            <span class="chevron" aria-hidden="true" />
            {iconOf(icon)}
            <span class="folder-name">{folder.name}</span>
            <span class="folder-count">{folder.items.length}</span>
          </button>
        );

        return (
          <li key={`folder:${key}`} data-items="">
            {hasEntries(menu) ? this.#row(menu, actionsFor(folder.name), toggle) : toggle}
            {collapse(open, <ul class="list folder-list">{folder.items.map(itemRow)}</ul>)}
          </li>
        );
      }),
    ];
  }

  #item(item: NavTreeItem, actionsFor: (label: string) => string): VElement {
    const button = (
      <button
        class="item"
        type="button"
        aria-current={item.id === this.active ? 'page' : undefined}
        title={item.description}
        onclick={() => this.#go(item)}
      >
        {iconOf(item.icon)}
        <span class="item-label">{item.label}</span>
        {this.#marked.includes(item.id) ? <span class="dot" aria-hidden="true" /> : null}
        {badgeOf(item.badge)}
      </button>
    );

    return hasEntries(item.menu) ? this.#row(item.menu, actionsFor(item.label), button) : button;
  }

  // A row with a menu: the item's button or the folder's toggle, and this package's menu button (a ⋯, no tab stop: one per row
  // would be too many) at its end, inside this package's context menu (the right click, the ContextMenu key and
  // Shift+F10 on the row).
  #row(menu: readonly MenuEntry[], label: string, content: VElement): VElement {
    return h(
      contextMenuTag(),
      { items: menu },
      <div class="row">
        {content}
        {h(
          menuButtonTag(),
          {
            class: 'row-menu',
            variant: 'subtle',
            placement: 'bottom-end',
            chevronless: true,
            tabindex: '-1',
            'aria-label': label,
            items: menu,
          },
          <span class="dots" aria-hidden="true" />,
        )}
      </div>,
    );
  }
}
