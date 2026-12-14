/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type {
  MenuEntry,
  NavTreeFolder,
  NavTreeGroup,
  NavTreeItem,
  NavTreeNavigateDetail,
  TopBarAction,
  TopBarUser,
} from '../../index.js';
import { ButtonElement } from '../button/button-element.js';
import { MenuButtonElement } from '../menu-button/menu-button-element.js';
import { foldersOf, groupsOf } from '../nav-tree/groups.js';
import { badgeOf, iconOf } from '../nav-tree/parts.js';
import { createRegistry } from '../shared/registry.js';
import { createLocalizer } from '../shared/texts.js';
import { UiConfigLink } from '../shared/ui-config.js';
import type { VElement } from '../shared/vdom/types.js';
import { h, render } from '../shared/vdom/vdom.js';
import { topBarStyleSheet } from './styles.js';
import { initialsOf, userMenuOf } from './user.js';

export { TopBarElement };

// A pane of a two-pane menu: a folder (`key` its name), or a group's items without a folder (`key` '', "General").
type Pane = { key: string; label: string | undefined; icon: string | undefined; items: readonly NavTreeItem[] };

// An entry of the line: an item (a button), or a menu (a group, or a folder of the items without a group).
type Entry =
  | { kind: 'item'; key: string; item: NavTreeItem }
  | {
    kind: 'menu';
    key: string;
    label: string;
    icon: string | undefined;
    panes: readonly Pane[];
    items: readonly NavTreeItem[];
  };

// A mouse on its way from a folder to the right pane does not switch the pane.
const PANE_HOVER_DELAY = 120;

const buttonTag = createRegistry('top-bar-button', () => class extends ButtonElement {});
const menuButtonTag = createRegistry('top-bar-menu-button', () => class extends MenuButtonElement {});

const idPart = (text: string) => text.replace(/[^a-z0-9]+/gi, '-');

/**
 * A top bar: a dark line with the brand (the slot `logo`, `headline`, `subheadline`), the navigation, the app's own
 * content (the slot `end`), the actions and the user. The navigation is the nav tree's data (`items`, `folders`,
 * `active`): the items without a group are entries of the line (buttons), each group an entry that opens a two-pane
 * menu (its folders on the left, the shown one's items on the right; its icon from `groups`); what does not fit is
 * in "More".
 *
 * A click on an item fires the cancelable `navigate` (`NavTreeNavigateDetail`, bubbling, composed): a router cancels
 * it and navigates itself; else the bar opens the item's `href` by script. The items are buttons, not links: the
 * browser shows no URL in its status line for them.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-top-bar headline="Back Office" active="employees"></app-top-bar>
 * ```
 *
 * @slot logo - Before the headline (only with `headline`), in place of the default logo (four squares).
 * @slot end - After the navigation, before the actions and the user.
 * @customElement
 */
class TopBarElement extends HTMLElement {
  static readonly observedAttributes = ['headline', 'subheadline', 'active', 'start-href'];

  readonly #link: UiConfigLink;

  readonly #root: HTMLElement;

  readonly #resizes: ResizeObserver | undefined;

  #items: readonly NavTreeItem[] = [];

  #folders: readonly NavTreeFolder[] = [];
  #groups: readonly NavTreeGroup[] = [];

  #actions: readonly TopBarAction[] = [];

  #user: TopBarUser | null = null;

  #userMenu: readonly MenuEntry[] = [];

  // How many entries at the end of the line do not fit (they are in "More").
  #overflow = 0;

  // The entry whose two-pane menu is open, and the pane shown in it (`undefined`: the active item's, else the first).
  #openKey: string | undefined;

  #paneShown: string | undefined;

  #paneTimer: ReturnType<typeof setTimeout> | undefined;

  #scheduled = false;

  constructor() {
    super();

    this.#link = new UiConfigLink({
      config: () => {
        this.shadowRoot!.adoptedStyleSheets = [topBarStyleSheet(this.#link.theme)];
        this.#render();
      },
      texts: () => this.#render(),
    });

    const root = this.attachShadow({ mode: 'open' });

    root.adoptedStyleSheets = [topBarStyleSheet(this.#link.theme)];
    this.#root = document.createElement('div');
    this.#root.style.display = 'contents';
    root.append(this.#root);
    this.#resizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => this.#measure());

    for (const property of ['items', 'folders', 'groups', 'actions', 'user', 'userMenu'] as const) {
      this.#upgradeProperty(property);
    }

    this.#render();
  }

  /** The brand: the app's name at the start of the line, with `subheadline` and the slot `logo`; `''`: none. */
  get headline(): string {
    return this.getAttribute('headline') ?? '';
  }

  set headline(value: string) {
    this.setAttribute('headline', value);
  }

  /** Beside the app's name, muted (only with `headline`). */
  get subheadline(): string {
    return this.getAttribute('subheadline') ?? '';
  }

  set subheadline(value: string) {
    this.setAttribute('subheadline', value);
  }

  /**
   * Where the brand leads (the attribute `start-href`), e.g. the app's start page: the brand is a button whose click
   * fires `navigate` with the id `''` (not canceled: opened by script); `''` (the default): the brand is no button.
   */
  get startHref(): string {
    return this.getAttribute('start-href') ?? '';
  }

  set startHref(value: string) {
    this.setAttribute('start-href', value);
  }

  /**
   * The navigation, the nav tree's items: those without a group are entries of the line, each group an entry with a
   * two-pane menu; a folder of the items without a group is an entry with a menu of one pane.
   */
  get items(): readonly NavTreeItem[] {
    return this.#items;
  }

  set items(value: readonly NavTreeItem[]) {
    this.#items = Object.freeze([...value]);
    this.#schedule();
  }

  /** The folders' icons, by their name and group (their `menu` is the nav tree's only). */
  get folders(): readonly NavTreeFolder[] {
    return this.#folders;
  }

  set folders(value: readonly NavTreeFolder[]) {
    this.#folders = Object.freeze([...value]);
    this.#schedule();
  }

  /** The groups' icons, by their name: before the name of a group's entry of the line. */
  get groups(): readonly NavTreeGroup[] {
    return this.#groups;
  }

  set groups(value: readonly NavTreeGroup[]) {
    this.#groups = Object.freeze([...value]);
    this.#schedule();
  }

  /** The id of the active item (`aria-current="page"`; its group's entry is marked too); `''`: none. */
  get active(): string {
    return this.getAttribute('active') ?? '';
  }

  set active(value: string) {
    this.setAttribute('active', value);
  }

  /** The icon buttons at the end of the line. */
  get actions(): readonly TopBarAction[] {
    return this.#actions;
  }

  set actions(value: readonly TopBarAction[]) {
    this.#actions = Object.freeze([...value]);
    this.#schedule();
  }

  /** The signed-in user: an avatar at the very end; `null` (the default): none. */
  get user(): TopBarUser | null {
    return this.#user;
  }

  set user(value: TopBarUser | null) {
    this.#user = value;
    this.#schedule();
  }

  /** The menu of the user's avatar (below the name); `[]` (the default): the avatar is no button. */
  get userMenu(): readonly MenuEntry[] {
    return this.#userMenu;
  }

  set userMenu(value: readonly MenuEntry[]) {
    this.#userMenu = Object.freeze([...value]);
    this.#schedule();
  }

  connectedCallback(): void {
    this.#link.connect(this);
    document.addEventListener('pointerdown', this.#onPointerDown, true);
    this.#resizes?.observe(this);
  }

  disconnectedCallback(): void {
    this.#link.disconnect();
    document.removeEventListener('pointerdown', this.#onPointerDown, true);
    this.#resizes?.disconnect();
    this.#toggle(undefined);
  }

  attributeChangedCallback(): void {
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

  // The entries of the line: the items without a group and their folders, then the groups.
  #entries(general: string): Entry[] {
    const iconOfFolder = (group: string, name: string) =>
      this.#folders.find((each) => each.name === name && (each.group ?? '') === group)?.icon;

    return groupsOf(this.#items).flatMap((group): Entry[] => {
      const { loose, folders } = foldersOf(group.items);

      const folderPanes = folders.map((folder): Pane => ({
        key: folder.name,
        label: folder.name,
        icon: iconOfFolder(group.name, folder.name),
        items: folder.items,
      }));

      if (group.name === '') {
        return [
          ...loose.map((item): Entry => ({ kind: 'item', key: `item:${item.id}`, item })),
          ...folderPanes.map((pane): Entry => ({
            kind: 'menu',
            key: `folder:${pane.key}`,
            label: pane.key,
            icon: pane.icon,
            panes: [pane],
            items: pane.items,
          })),
        ];
      }

      const panes = [
        ...(loose.length > 0
          ? [{ key: '', label: folderPanes.length > 0 ? general : undefined, icon: undefined, items: loose }]
          : []),
        ...folderPanes,
      ];

      return [{
        kind: 'menu',
        key: `group:${group.name}`,
        label: group.name,
        icon: this.#groups.find((each) => each.name === group.name)?.icon,
        panes,
        items: group.items,
      }];
    });
  }

  // A click on an item or the brand (buttons, not links: no URL in the browser's status line) and a choice in
  // "More": fires `navigate`; when nobody canceled it, the item is opened by script.
  #open(item: NavTreeItem): void {
    if (this.#navigate(item)) {
      window.location.assign(item.href);
    }

    this.#toggle(undefined);
  }

  // Whether nobody canceled it.
  #navigate(item: NavTreeItem): boolean {
    const detail: NavTreeNavigateDetail = { id: item.id, href: item.href };

    return this.dispatchEvent(new CustomEvent('navigate', { detail, bubbles: true, composed: true, cancelable: true }));
  }

  // Opens the two-pane menu of an entry (`undefined`: closes the open one).
  #toggle(key: string | undefined): void {
    clearTimeout(this.#paneTimer);

    if (this.#openKey !== key) {
      this.#openKey = key;
      this.#paneShown = undefined;
      this.#render();
    }
  }

  // Closes the open menu, the focus back on its entry.
  #closeToEntry(): void {
    const key = this.#openKey;

    if (key !== undefined) {
      this.#toggle(undefined);
      this.#root.querySelector<HTMLElement>(`[data-entry="${CSS.escape(key)}"]`)?.focus();
    }
  }

  #showPane(key: string): void {
    clearTimeout(this.#paneTimer);

    if (this.#paneShown !== key) {
      this.#paneShown = key;
      this.#render();
    }
  }

  // A pointer down outside the open menu and the entries closes it (also on the bar's other buttons).
  readonly #onPointerDown = (event: Event): void => {
    if (this.#openKey === undefined) {
      return;
    }

    const inside = event.composedPath().some((target) =>
      target instanceof Element && (target.hasAttribute('data-pane-menu') || target.hasAttribute('data-entry'))
    );

    if (!inside) {
      this.#toggle(undefined);
    }
  };

  // The focus has left the bar (not to nowhere: a click on a menu's free space): the menu closes.
  #onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;

    if (next instanceof Node && !this.#root.contains(next)) {
      this.#toggle(undefined);
    }
  }

  // Left and Right (Home, End) between the entries of the line that fit and "More"; Escape closes the open menu.
  #onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.#openKey !== undefined) {
      event.preventDefault();
      this.#closeToEntry();

      return;
    }

    const target = event.composedPath().find((each) => each instanceof HTMLElement && each.matches('.tab, .more'));
    const stops = [
      ...this.#root.querySelectorAll<HTMLElement>('.entry-list > li:not([data-overflowing]) > .tab, .more'),
    ];
    const index = stops.indexOf(target as HTMLElement);

    const next = ({
      ArrowRight: stops[index + 1],
      ArrowLeft: stops[index - 1],
      Home: stops[0],
      End: stops.at(-1),
    } as Record<string, HTMLElement | undefined>)[event.key];

    if (index >= 0 && next !== undefined) {
      event.preventDefault();
      next.focus();
    }
  }

  // Up and Down (Home, End) in a pane (on the left they also show the folder); Right from the folders to the first
  // item on the right, Left back to the shown folder.
  #onPaneKeyDown(event: KeyboardEvent): void {
    const target = event.composedPath()[0] as HTMLElement;
    const tabs = [...this.#root.querySelectorAll<HTMLElement>('.pane-tab')];
    const items = [...this.#root.querySelectorAll<HTMLElement>('.pane[data-shown] .pane-item')];
    const inTabs = tabs.includes(target);
    const stops = inTabs ? tabs : items;
    const index = stops.indexOf(target);

    if (index < 0) {
      return;
    }

    const next = ({
      ArrowDown: stops[index + 1],
      ArrowUp: stops[index - 1],
      Home: stops[0],
      End: stops.at(-1),
      ArrowRight: inTabs ? items[0] : undefined,
      ArrowLeft: inTabs ? undefined : tabs.find((tab) => tab.getAttribute('aria-selected') === 'true'),
    } as Record<string, HTMLElement | undefined>)[event.key];

    if (next !== undefined) {
      event.preventDefault();
      // A folder shows its pane when focused.
      next.focus();
    }
  }

  // The entries that wrapped into the cut-off second row are counted: they go into "More".
  #measure(): void {
    const entries = [...this.#root.querySelectorAll<HTMLElement>('.entry-list > li')];
    const top = entries[0]?.offsetTop ?? 0;
    const overflow = entries.filter((entry) => entry.offsetTop > top + 1).length;

    if (overflow !== this.#overflow) {
      this.#overflow = overflow;
      this.#render();
    }
  }

  // The open menu is a popover (the top layer), placed at its entry by anchor positioning.
  #showPopover(): void {
    const menu = this.#root.querySelector<HTMLElement>('[data-pane-menu]');

    if (menu === null || !('showPopover' in menu) || !menu.isConnected) {
      return;
    }

    for (const entry of this.#root.querySelectorAll<HTMLElement>('[data-entry]')) {
      entry.style.setProperty('anchor-name', entry.dataset['entry'] === this.#openKey ? '--top-bar-entry' : 'none');
    }

    menu.style.setProperty('position-anchor', '--top-bar-entry');

    if (!menu.hasAttribute('data-shown-popover')) {
      menu.setAttribute('data-shown-popover', '');
      menu.showPopover();
    }
  }

  #render(): void {
    const text = createLocalizer(this.#link.i18n);
    const entries = this.#entries(text('topBarGeneral', null));
    const active = this.active;
    const hidden = Math.min(this.#overflow, entries.length);
    const open = entries.find((entry) => entry.kind === 'menu' && entry.key === this.#openKey);

    if (open === undefined) {
      this.#openKey = undefined;
    }

    render(
      <header
        class="bar"
        onkeydown={(event: KeyboardEvent) => this.#onKeyDown(event)}
        onfocusout={(event: FocusEvent) => this.#onFocusOut(event)}
      >
        <div class="line">
          {h(
            this.startHref === '' ? 'div' : 'button',
            {
              class: 'brand',
              key: this.startHref === '' ? 'brand' : 'brand-button',
              hidden: this.headline === '',
              type: this.startHref === '' ? undefined : 'button',
              onclick: this.startHref === ''
                ? undefined
                : () => this.#open({ id: '', label: this.headline, href: this.startHref }),
            },
            <span class="logo" aria-hidden="true">
              <slot name="logo">
                <span class="default-logo" />
              </slot>
            </span>,
            <span class="brand-text">
              <span class="title">{this.headline}</span>
              {this.subheadline === '' ? null : <span class="subtitle">{this.subheadline}</span>}
            </span>,
          )}
          <nav class="entries" aria-label={text('topBarNavigation', null)}>
            <ul class="entry-list">
              {entries.map((entry, index) => (
                <li
                  key={entry.key}
                  data-overflowing={index >= entries.length - hidden ? '' : undefined}
                  inert={index >= entries.length - hidden}
                >
                  {this.#entry(entry, active)}
                </li>
              ))}
            </ul>
            {hidden > 0 ? this.#more(entries.slice(entries.length - hidden), active, text('topBarMore', null)) : null}
          </nav>
          <div class="end">
            <slot name="end" />
            {this.#actions.map((action) => this.#action(action))}
            {this.#user === null ? null : this.#avatar(this.#user, text('topBarAccount', { name: this.#user.name }))}
          </div>
        </div>
        {open?.kind === 'menu' ? this.#paneMenu(open, active) : null}
      </header>,
      this.#root,
    );

    this.#showPopover();
    this.#measure();
  }

  #entry(entry: Entry, active: string): VElement {
    if (entry.kind === 'item') {
      const { item } = entry;

      return (
        <button
          class="tab"
          type="button"
          aria-current={item.id === active ? 'page' : undefined}
          title={item.description}
          onclick={() => this.#open(item)}
        >
          {iconOf(item.icon)}
          <span>{item.label}</span>
          {badgeOf(item.badge)}
        </button>
      );
    }

    const { key } = entry;
    const open = this.#openKey === key;

    // The disclosure pattern of site navigation: a button with `aria-expanded`. A click opens and closes; while one is
    // open, a mouse over another entry switches to it; Down opens it and goes into it.
    return (
      <button
        type="button"
        class="tab"
        data-entry={key}
        aria-expanded={String(open)}
        aria-current={entry.items.some((item) => item.id === active) ? 'true' : undefined}
        onclick={() => this.#toggle(open ? undefined : key)}
        onpointerenter={(event: PointerEvent) => {
          if (event.pointerType === 'mouse' && this.#openKey !== undefined && this.#openKey !== key) {
            this.#toggle(key);
          }
        }}
        onkeydown={(event: KeyboardEvent) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            this.#toggle(key);
            this.#root.querySelector<HTMLElement>('.pane-tab[aria-selected="true"], .pane-item')?.focus();
          }
        }}
      >
        {iconOf(entry.icon)}
        <span>{entry.label}</span>
        <span class="chevron" aria-hidden="true" />
      </button>
    );
  }

  // "More": the entries that do not fit, in this package's menu button; a menu's items under its name.
  #more(entries: readonly Entry[], active: string, label: string): VElement {
    const itemOf = (item: NavTreeItem) => ({
      label: item.label,
      ...(item.icon === undefined ? {} : { icon: item.icon }),
      onSelect: () => this.#open(item),
    });

    const items: MenuEntry[] = entries.map((entry) =>
      entry.kind === 'item' ? itemOf(entry.item) : { label: entry.label, items: entry.items.map(itemOf) }
    );

    const current = entries.some((entry) =>
      entry.kind === 'item' ? entry.item.id === active : entry.items.some((item) => item.id === active)
    );

    return h(
      menuButtonTag(),
      { class: 'more', variant: 'subtle', placement: 'bottom-end', 'data-current': current ? '' : undefined, items },
      label,
    );
  }

  #action(action: TopBarAction): VElement {
    const icon = <span class="action-icon" style={`mask-image: ${action.icon}`} aria-hidden="true" />;
    const props = {
      key: action.id,
      class: 'action',
      variant: 'subtle',
      title: action.label,
      'aria-label': action.label,
    };

    return action.menu === undefined
      ? h(buttonTag(), { ...props, type: 'button', onclick: () => action.onSelect?.() }, icon)
      : h(menuButtonTag(), { ...props, placement: 'bottom-end', chevronless: true, items: action.menu }, icon);
  }

  // The avatar (the picture, else the initials); with a menu a button that opens it, the name on top of it.
  #avatar(user: TopBarUser, label: string): VElement {
    const avatar = user.avatar === undefined
      ? <span class="avatar" aria-hidden="true">{initialsOf(user.name)}</span>
      : <img class="avatar" src={user.avatar} alt="" />;

    if (this.#userMenu.length === 0) {
      return <div class="user" role="img" aria-label={user.name} title={user.name}>{avatar}</div>;
    }

    return h(
      menuButtonTag(),
      {
        class: 'user',
        variant: 'subtle',
        placement: 'bottom-end',
        chevronless: true,
        title: user.name,
        'aria-label': label,
        items: userMenuOf(user, this.#userMenu),
      },
      avatar,
    );
  }

  // The menu of the open entry: on the left its folders (its items without a folder first, as "General"), on the right
  // the items of the shown one, with their descriptions. A vertical tablist and its tabpanel; a menu of one pane has
  // only the right side, with the folder's name as its heading.
  #paneMenu(entry: Extract<Entry, { kind: 'menu' }>, active: string): VElement {
    const { panes } = entry;
    const activePane = panes.find((pane) => pane.items.some((item) => item.id === active));
    const shown = panes.find((pane) => pane.key === this.#paneShown) ?? activePane ?? panes[0];
    const single = panes.length === 1;
    const tabId = (pane: Pane) => `pane-tab-${idPart(pane.key)}`;

    return (
      <div
        class="pane-menu"
        key={`menu:${entry.key}`}
        popover="manual"
        data-pane-menu=""
        role="group"
        aria-label={entry.label}
        onkeydown={(event: KeyboardEvent) => this.#onPaneKeyDown(event)}
      >
        {single ? null : (
          <div class="pane-tabs" role="tablist" aria-orientation="vertical">
            {panes.map((pane) => (
              <button
                type="button"
                class="pane-tab"
                role="tab"
                id={tabId(pane)}
                aria-selected={String(pane === shown)}
                aria-controls="pane"
                tabindex={pane === shown ? '0' : '-1'}
                data-current={pane === activePane ? '' : undefined}
                onclick={() => this.#showPane(pane.key)}
                onfocus={() => this.#showPane(pane.key)}
                onpointerenter={(event: PointerEvent) => {
                  if (event.pointerType === 'mouse') {
                    clearTimeout(this.#paneTimer);
                    this.#paneTimer = setTimeout(() => this.#showPane(pane.key), PANE_HOVER_DELAY);
                  }
                }}
                onpointerleave={() => clearTimeout(this.#paneTimer)}
              >
                {iconOf(pane.icon)}
                <span class="pane-tab-label">{pane.label}</span>
                <span class="chevron" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
        <div class="pane-stack">
          {panes.map((pane) => (
            <div
              class="pane"
              key={pane.key}
              id={pane === shown ? 'pane' : undefined}
              role={single ? undefined : 'tabpanel'}
              aria-labelledby={single ? undefined : tabId(pane)}
              data-shown={pane === shown ? '' : undefined}
              inert={pane !== shown}
            >
              {single && pane.label !== undefined && pane.label !== entry.label
                ? (
                  <h3 class="pane-heading">
                    {iconOf(pane.icon)}
                    <span>{pane.label}</span>
                  </h3>
                )
                : null}
              <ul class="pane-list">
                {pane.items.map((item) => (
                  <li key={item.id}>
                    <button
                      class="pane-item"
                      type="button"
                      aria-current={item.id === active ? 'page' : undefined}
                      onclick={() => this.#open(item)}
                    >
                      {iconOf(item.icon)}
                      <span class="pane-item-text">
                        <span class="pane-item-label">{item.label}</span>
                        {item.description === undefined
                          ? null
                          : <span class="pane-item-description">{item.description}</span>}
                      </span>
                      {badgeOf(item.badge)}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    );
  }
}
