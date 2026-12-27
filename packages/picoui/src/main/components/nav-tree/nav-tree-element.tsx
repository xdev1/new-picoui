/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/nav-tree/nav-tree-element.js';
import type {
  IconContent,
  MenuEntry,
  NavTreeDensity,
  NavTreeFolder,
  NavTreeGroupDisplay,
  NavTreeItem,
  NavTreeNavigateDetail,
  SelectionAppearance,
} from '../../index.js';
import { ButtonElement } from '../button/button-element.js';
import { ContextMenuElement } from '../context-menu/context-menu-element.js';
import { MenuButtonElement } from '../menu-button/menu-button-element.js';
import { SelectFieldElement } from '../select-field/select-field-element.js';
import { Icon } from '../shared/app-content.js';
import { component, createHost } from '../shared/component.js';
import { isFilled } from '../shared/elements.js';
import { createRegistry } from '../shared/registry.js';
import { createLocalizer } from '../shared/texts.js';
import { withTooltip } from '../shared/tooltip.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';
import { TooltipElement } from '../tooltip/tooltip-element.js';
import type { NavGroup } from './groups.js';
import { entriesOf, folderPathOf, groupsOf } from './groups.js';
import { actionOf, badgeOf, iconOf } from './parts.js';
import { navTreeStyles } from './styles.js';

export { NavTreeElement };

const groupDisplays = ['sections', 'collapsible', 'select'] as const;
const densities = ['compact', 'normal', 'comfortable'] as const;
const selectionAppearances = ['neutral', 'accent'] as const;

// Above this many items, collapsible groups start closed (but the active item's and the one without a name).
const MANY = 30;

// Internal (the app frame's): the rows hang on a guide line from what the host shows above the tree, its root.
const ROOTED = 'data-rooted';

// The group select's value of a group: never empty (the group without a name), which the field takes as no value.
const GROUP_VALUE_PREFIX = 'group:';

const buttonTag = createRegistry('nav-tree-button', () => class extends ButtonElement {});
const menuButtonTag = createRegistry('nav-tree-menu-button', () => class extends MenuButtonElement {});
const contextMenuTag = createRegistry('nav-tree-context-menu', () => class extends ContextMenuElement {});
const selectFieldTag = createRegistry('nav-tree-select-field', () => class extends SelectFieldElement {});
const tooltipTag = createRegistry('nav-tree-tooltip', () => class extends TooltipElement {});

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
 */
class NavTreeElement extends component({
  props: {
    items: {
      type: Array,
      default: [] as readonly NavTreeItem[],
    },
    folders: {
      type: Array,
      default: [] as readonly NavTreeFolder[],
    },
    headline: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    headlineIcon: {
      type: String,
      orObject: true,
      default: '' as IconContent,
      attr: { reflected: true },
    },
    active: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    marked: {
      type: Array,
      default: [] as readonly string[],
    },
    collapsedFolders: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    groupDisplay: {
      type: String,
      default: 'sections' as NavTreeGroupDisplay,
      check: (value) => groupDisplays.includes(value),
      attr: { reflected: true },
    },
    density: {
      type: String,
      default: 'normal' as NavTreeDensity,
      check: (value) => densities.includes(value),
      attr: { reflected: true },
    },
    selectionAppearance: {
      type: String,
      default: 'accent' as SelectionAppearance,
      check: (value) => selectionAppearances.includes(value),
      attr: { reflected: true },
    },
  },
  styles: navTreeStyles,
  observedAttributes: [ROOTED],
  events: {
    navigate: {
      type: CustomEvent<NavTreeNavigateDetail>,
    },
  },
}) implements api.NavTreeElement {
  readonly #host = createHost(this, () => this.#render());

  // The active item the select's group followed last.
  #followed = '';

  // What the user chose, while the element lives: the groups and folders opened or closed (by `group` and
  // `group/folder`), and the group shown with `group-display="select"` (else the active item's).
  #open: Record<string, boolean> = {};

  #chosen: string | undefined;

  #hasTop = false;

  #hasBottom = false;

  // Whether the list has more than fits, so scrolls: only then it keeps the wheel to itself (`data-scrolls`).
  #scrolls = false;

  readonly #sizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => this.#measure());

  constructor() {
    super();

    this.#host.addController({
      // The list and what is in it: a folder that opens changes only the latter's height.
      hostUpdated: () => {
        const scroll = this.shadowRoot?.querySelector('.scroll');

        for (const element of [scroll, scroll?.firstElementChild]) {
          if (element) {
            this.#sizes?.observe(element);
          }
        }
      },
      hostDisconnected: () => this.#sizes?.disconnect(),
    });
  }

  #measure(): void {
    const scroll = this.shadowRoot?.querySelector('.scroll');
    const scrolls = scroll !== null && scroll !== undefined && scroll.scrollHeight > scroll.clientHeight;

    if (scrolls !== this.#scrolls) {
      this.#scrolls = scrolls;
      this.#host.requestUpdate();
    }
  }

  #setOpen(key: string, open: boolean): void {
    this.#open = { ...this.#open, [key]: open };
    this.#host.requestUpdate();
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
    return [...this.shadowRoot!.querySelectorAll<HTMLElement>('.item, .group-toggle, .folder-toggle')]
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
        // Its own box's first row (a subfolder's toggle is in its folder's box too).
        const box = [...(target.closest('[data-items]')?.children ?? [])].find((child) =>
          child.classList.contains('collapse')
        );

        next = box?.querySelector<HTMLElement>('.item, [data-toggle]');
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

    this.#host.requestUpdate();
  }

  #render(): VElement {
    // A new active item in another group: the select shows its group.
    if (this.active !== this.#followed) {
      this.#followed = this.active;

      const item = this.items.find((each) => each.id === this.active);

      if (item !== undefined) {
        this.#chosen = item.group ?? '';
      }
    }

    const text = createLocalizer(this.#host.i18n);
    const other = text('navTreeOther', null);
    const groups = groupsOf(this.items);
    const activeGroup = this.items.find((item) => item.id === this.active)?.group ?? '';
    const actionsFor = (label: string) => text('navTreeActionsFor', { label });
    const collapsible = this.groupDisplay === 'collapsible';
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
          this.#host.requestUpdate();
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
            const label = group.name === '' ? (groups.length > 1 && collapsible ? other : '') : group.name;
            const list = (
              <ul class={this.hasAttribute(ROOTED) ? 'list folder-list' : 'list'}>
                {this.#groupRows(group, actionsFor)}
              </ul>
            );

            if (!collapsible || label === '') {
              return (
                <section class="section" key={`section:${group.name}`}>
                  {label === '' ? <hr class="section-rule" /> : <h2 class="section-label">{label}</h2>}
                  {list}
                </section>
              );
            }

            const open = this.#open[group.name]
              ?? (this.items.length <= MANY || group.name === activeGroup || group.name === '');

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

    return (
      <div class="layout" onkeydown={(event: KeyboardEvent) => this.#onKeyDown(event)}>
        <div class="head" data-headline={headline === '' ? undefined : ''}>
          <div class="headline" hidden={headline === ''}>
            {headlineIcon === ''
              ? null
              : <Icon class="headline-icon" icon={headlineIcon} />}
            <span class="headline-text">{headline}</span>
          </div>
          <div class="top" hidden={!this.#hasTop}>
            <slot name="top" onslotchange={(event: Event) => this.#onSlotChange(event)} />
          </div>
          {select}
        </div>
        <div class="scroll" data-scrolls={this.#scrolls ? '' : undefined}>{tree}</div>
        <div class="bottom" hidden={!this.#hasBottom}>
          <slot name="bottom" onslotchange={(event: Event) => this.#onSlotChange(event)} />
        </div>
      </div>
    );
  }

  // The rows of a group, in the order of its items: an item without a folder, or a folder (collapsible; open by
  // default, with `collapsedFolders` only the active item's) with its items, at its first item's place. Beside a
  // folder, an item without one has the room of the folder's chevron before it (`data-aligned`), so the icons and the
  // texts of both are in line. A folder's subfolders (`NavTreeFolder.folder`) are rows of it the same way.
  // With a root (`data-rooted`) the rows are like a folder's: a folder looks like a subfolder.
  #groupRows(group: NavGroup<NavTreeItem>, actionsFor: (label: string) => string): VElement[] {
    const pathOf = (item: NavTreeItem) => folderPathOf(this.folders, item);
    const entries = entriesOf(group.items, (item) => pathOf(item)[0]);
    const rooted = this.hasAttribute(ROOTED);
    const aligned = !rooted && entries.some((entry) => 'folder' in entry) ? '' : undefined;

    return entries.map((entry) => {
      if ('item' in entry) {
        return <li key={`item:${entry.item.id}`} data-aligned={aligned}>{this.#item(entry.item, actionsFor)}</li>;
      }

      const rows = entriesOf(entry.folder.items, (item) => pathOf(item)[1]).map((inner) =>
        'item' in inner
          ? <li key={`item:${inner.item.id}`}>{this.#item(inner.item, actionsFor)}</li>
          : this.#folderRow(
            group.name,
            [entry.folder.name, inner.folder.name],
            inner.folder,
            <ul class="list folder-list subfolder-list">
              {inner.folder.items.map((item) => <li key={`item:${item.id}`}>{this.#item(item, actionsFor)}</li>)}
            </ul>,
            actionsFor,
          )
      );

      return this.#folderRow(
        group.name,
        [entry.folder.name],
        entry.folder,
        <ul class="list folder-list">{rows}</ul>,
        actionsFor,
      );
    });
  }

  // A folder's row (`path`: the folders it is in, then its own name): its toggle, then its rows, sliding open and closed.
  #folderRow(
    group: string,
    path: readonly string[],
    folder: NavGroup<NavTreeItem>,
    content: VElement,
    actionsFor: (label: string) => string,
  ): VElement {
    const key = [group, ...path].join('/');
    const hasActive = folder.items.some((item) => item.id === this.active);
    const open = this.#open[key] ?? (!this.collapsedFolders || hasActive);

    const { icon, menu } = this.folders.find((each) => each.name === folder.name && (each.group ?? '') === group)
      ?? {};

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
      <li
        key={`folder:${key}`}
        data-items=""
        data-subfolder={path.length > 1 || this.hasAttribute(ROOTED) ? '' : undefined}
      >
        {hasEntries(menu) ? this.#row(menu, actionsFor(folder.name), toggle) : toggle}
        {collapse(open, content)}
      </li>
    );
  }

  #item(item: NavTreeItem, actionsFor: (label: string) => string): VElement {
    const button = withTooltip(
      tooltipTag(),
      item.description,
      <button
        class="item"
        type="button"
        aria-current={item.id === this.active ? 'page' : undefined}
        onclick={() => this.#go(item)}
      >
        {iconOf(item.icon)}
        <span class="item-label">{item.label}</span>
        {this.marked.includes(item.id) ? <span class="dot" aria-hidden="true" /> : null}
        {badgeOf(item.badge)}
      </button>,
    );

    return hasEntries(item.menu) || item.action !== undefined
      ? this.#row(item.menu, actionsFor(item.label), button, item.action)
      : button;
  }

  // A row with more than its button: the item's button or the folder's toggle, then at its end an item's action (an
  // icon button) and, with a menu, this package's menu button (a ⋯, no tab stop: one per row would be too many), the
  // row inside this package's context menu then (the right click, the ContextMenu key and Shift+F10 on the row).
  #row(
    menu: readonly MenuEntry[] | undefined,
    label: string,
    content: VElement,
    action?: NavTreeItem['action'],
  ): VElement {
    const row = (
      <div
        class="row"
        data-menu={hasEntries(menu) ? '' : undefined}
        data-action={action === undefined ? undefined : ''}
      >
        {content}
        {action === undefined ? null : actionOf(action, buttonTag(), tooltipTag())}
        {hasEntries(menu)
          ? h(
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
          )
          : null}
      </div>
    );

    return hasEntries(menu) ? h(contextMenuTag(), { items: menu }, row) : row;
  }
}
