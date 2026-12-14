/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type {
  CockpitCloseDetail,
  CockpitNav,
  MenuEntry,
  MenuItem,
  MenuPlacement,
  MenuSection,
  NavTreeFolder,
  NavTreeGroup,
  NavTreeItem,
  NavTreeNavigateDetail,
  TopBarAction,
  TopBarUser,
} from '../../index.js';
import { ButtonElement } from '../button/button-element.js';
import { ContextMenuElement } from '../context-menu/context-menu-element.js';
import { MenuButtonElement } from '../menu-button/menu-button-element.js';
import { foldersOf, groupsOf } from '../nav-tree/groups.js';
import { NavTreeElement } from '../nav-tree/nav-tree-element.js';
import { checkedValue, enumAttribute } from '../shared/attributes.js';
import { isFilled } from '../shared/elements.js';
import { createRegistry } from '../shared/registry.js';
import { createLocalizer } from '../shared/texts.js';
import { UiConfigLink } from '../shared/ui-config.js';
import { constant } from '../shared/utils.js';
import type { VElement } from '../shared/vdom/types.js';
import { h, render } from '../shared/vdom/vdom.js';
import { TextFieldElement } from '../text-field/text-field-element.js';
import { TopBarElement } from '../top-bar/top-bar-element.js';
import { initialsOf, userMenuOf } from '../top-bar/user.js';
import { cockpitStyleSheet } from './styles.js';
import { taskMenuOf } from './task-menu.js';

export { CockpitElement };

const NAVS = constant(['top', 'side'] as const);

// Narrower than this (its own width, in px), the navigation is a drawer.
const NARROW = 720;

const topBarTag = createRegistry('cockpit-top-bar', () => class extends TopBarElement {});
const navTreeTag = createRegistry('cockpit-nav-tree', () => class extends NavTreeElement {});
const buttonTag = createRegistry('cockpit-button', () => class extends ButtonElement {});
const menuButtonTag = createRegistry('cockpit-menu-button', () => class extends MenuButtonElement {});
const contextMenuTag = createRegistry('cockpit-context-menu', () => class extends ContextMenuElement {});
const textFieldTag = createRegistry('cockpit-text-field', () => class extends TextFieldElement {});

// A section of the start page: the items without a group (no heading), a group's items without a folder (the group's
// name), a folder (its name and icon).
type StartSection = { key: string; label: string; icon: string | undefined; items: readonly NavTreeItem[] };

type Localizer = ReturnType<typeof createLocalizer>;

/**
 * The frame of an app: its navigation (a top bar, or a sidebar with a nav tree; in a narrow window a drawer), the
 * app's content (the default slot) beside it, and a start page of the navigation's items as cards. One set of data
 * for all of them (`items`, `folders`, `groups`, `active`; `actions`, `user`, `userMenu`).
 *
 * It fills its container (the app gives the height, e.g. `100dvh`); only the content scrolls. It never changes
 * `active` itself: a click on an item, a card, a task or the brand (buttons, not links) fires the cancelable
 * `navigate` (`NavTreeNavigateDetail`, bubbling, composed; the brand's with the id `''`), which the app's router
 * cancels and answers; else the cockpit opens the `href` by script.
 *
 * With open items (`open`), a taskbar below the content: a task per open item (a click fires `navigate`) with a
 * context menu (Close, Close others, Close to the right, Close all: a `close` per closed task) and a close
 * button, which fires `close` (`CockpitCloseDetail`, bubbling, composed); the app removes the item from `open`.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-cockpit headline="Back Office" active="employees" start-page><main>…</main></app-cockpit>
 * ```
 *
 * @slot - The app's content.
 * @slot logo - Before the headline, in place of the default logo (four squares).
 * @slot end - The app's own in the navigation: in the top bar before the actions, in the sidebar above its foot.
 * @customElement
 */
class CockpitElement extends HTMLElement {
  static readonly observedAttributes = ['headline', 'subheadline', 'active', 'nav', 'start-page', 'start-href'];

  readonly #link: UiConfigLink;

  readonly #root: HTMLElement;

  readonly #resizes: ResizeObserver | undefined;

  #items: readonly NavTreeItem[] = [];

  #folders: readonly NavTreeFolder[] = [];
  #groups: readonly NavTreeGroup[] = [];

  #actions: readonly TopBarAction[] = [];

  #user: TopBarUser | null = null;

  #userMenu: readonly MenuEntry[] = [];

  #open: readonly string[] = [];

  // The taskbar's state: a close came from inside it (so the focus stays in it), the focus is to go to the task with
  // the tab stop after the next render, and the tasks and the active one of the last render.
  #closing = false;

  #focusTask = false;

  #shownTasks = '';

  #narrow = false;

  #drawerOpen = false;

  #filter = '';

  #hasEnd = false;

  #scheduled = false;

  constructor() {
    super();

    this.#link = new UiConfigLink({
      config: () => {
        this.shadowRoot!.adoptedStyleSheets = [cockpitStyleSheet(this.#link.theme)];
        this.#render();
      },
      texts: () => this.#render(),
    });

    const root = this.attachShadow({ mode: 'open' });

    root.adoptedStyleSheets = [cockpitStyleSheet(this.#link.theme)];
    this.#root = document.createElement('div');
    this.#root.style.display = 'contents';
    root.append(this.#root);

    this.#resizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(([entry]) => {
      const narrow = (entry?.contentRect.width ?? Infinity) < NARROW;

      if (narrow !== this.#narrow) {
        this.#narrow = narrow;
        this.#drawerOpen = false;
        this.#render();
      }
    });

    // A choice in the navigation closes the drawer.
    this.addEventListener('navigate', () => {
      if (this.#drawerOpen) {
        this.#drawerOpen = false;
        this.#schedule();
      }
    });

    for (const property of ['items', 'folders', 'groups', 'actions', 'user', 'userMenu', 'open'] as const) {
      this.#upgradeProperty(property);
    }

    this.#render();
  }

  /** The app's name, in the navigation and as the start page's title; `''`: none. */
  get headline(): string {
    return this.getAttribute('headline') ?? '';
  }

  set headline(value: string) {
    this.setAttribute('headline', value);
  }

  /** Beside or below the app's name, muted; the start page's second line. */
  get subheadline(): string {
    return this.getAttribute('subheadline') ?? '';
  }

  set subheadline(value: string) {
    this.setAttribute('subheadline', value);
  }

  /** The navigation: the nav tree's items (see `NavTreeElement`, `TopBarElement`). */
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

  /** The groups' icons, by their name: the top bar's. */
  get groups(): readonly NavTreeGroup[] {
    return this.#groups;
  }

  set groups(value: readonly NavTreeGroup[]) {
    this.#groups = Object.freeze([...value]);
    this.#schedule();
  }

  /** The id of the active item; `''` (the default): none (with `startPage`: the start page shows). */
  get active(): string {
    return this.getAttribute('active') ?? '';
  }

  set active(value: string) {
    this.setAttribute('active', value);
  }

  /** The attribute `nav`: `top` (the default) or `side`; in a narrow cockpit (below 720px) always a drawer. */
  get nav(): CockpitNav {
    return enumAttribute(this.getAttribute('nav'), NAVS, 'top');
  }

  set nav(value: CockpitNav) {
    this.setAttribute('nav', checkedValue(value, NAVS, 'nav'));
  }

  /**
   * The start page (the attribute `start-page`): while no item is active, the items as cards (with a filter) in
   * place of the app's content, and the brand is a button that leads to it (`startHref`).
   */
  get startPage(): boolean {
    return this.hasAttribute('start-page');
  }

  set startPage(value: boolean) {
    this.toggleAttribute('start-page', value);
  }

  /** Where the brand leads with a start page (the attribute `start-href`, `#` by default). */
  get startHref(): string {
    return this.getAttribute('start-href') ?? '#';
  }

  set startHref(value: string) {
    this.setAttribute('start-href', value);
  }

  /** The icon buttons of the navigation (see `TopBarAction`). */
  get actions(): readonly TopBarAction[] {
    return this.#actions;
  }

  set actions(value: readonly TopBarAction[]) {
    this.#actions = Object.freeze([...value]);
    this.#schedule();
  }

  /** The signed-in user; `null` (the default): none. */
  get user(): TopBarUser | null {
    return this.#user;
  }

  set user(value: TopBarUser | null) {
    this.#user = value;
    this.#schedule();
  }

  /** The menu of the user. */
  get userMenu(): readonly MenuEntry[] {
    return this.#userMenu;
  }

  set userMenu(value: readonly MenuEntry[]) {
    this.#userMenu = Object.freeze([...value]);
    this.#schedule();
  }

  /**
   * The ids of the open items, in the taskbar's order; `[]` (the default): no taskbar. An id of no item is not shown.
   * The app's: it adds an item it opened, and removes one on `close`.
   */
  get open(): readonly string[] {
    return this.#open;
  }

  set open(value: readonly string[]) {
    this.#open = Object.freeze([...value]);
    // A task closed from inside the taskbar: the focus stays in it.
    this.#focusTask ||= this.#closing;
    this.#schedule();
  }

  connectedCallback(): void {
    this.#link.connect(this);
    this.#resizes?.observe(this);
  }

  disconnectedCallback(): void {
    this.#link.disconnect();
    this.#resizes?.disconnect();
  }

  attributeChangedCallback(name: string): void {
    // An item was opened: the start page's filter starts empty the next time.
    if (name === 'active' && this.active !== '') {
      this.#filter = '';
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

  // A click on a card, a task or the brand (buttons, not links: no URL in the browser's status line) fires
  // `navigate`; when nobody canceled it, the item is opened by script.
  #go(id: string, href: string): void {
    const detail: NavTreeNavigateDetail = { id, href };

    if (this.dispatchEvent(new CustomEvent('navigate', { detail, bubbles: true, composed: true, cancelable: true }))) {
      window.location.assign(href);
    }
  }

  // Fires `close` for a task; the app removes the item from `open` (while the event is dispatched, the focus then
  // stays in the taskbar).
  #close(id: string): void {
    const detail: CockpitCloseDetail = { id };

    this.#closing = this.shadowRoot!.activeElement?.closest('.taskbar') != null;
    this.dispatchEvent(new CustomEvent('close', { detail, bubbles: true, composed: true }));
    this.#closing = false;
  }

  // The taskbar's keys: Left and Right (the other way round right-to-left), Home and End move between the tasks,
  // Delete closes the focused one.
  #taskKey(event: KeyboardEvent): void {
    const links = [...this.#root.querySelectorAll<HTMLElement>('.task-button')];
    const index = links.indexOf(this.shadowRoot!.activeElement as HTMLElement);

    if (index === -1) {
      return;
    }

    const forward = getComputedStyle(this).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const backward = forward === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight';

    const targets: Readonly<Record<string, HTMLElement | undefined>> = {
      [forward]: links[index + 1],
      [backward]: links[index - 1],
      Home: links[0],
      End: links.at(-1),
    };

    if (event.key === 'Delete') {
      event.preventDefault();
      this.#close(links[index]!.dataset['id']!);
    } else if (event.key in targets) {
      event.preventDefault();
      targets[event.key]?.focus();
    }
  }

  // After a render: the focus to the task with the tab stop (one was closed from inside the taskbar), and the active
  // task into view when the tasks or the active one changed.
  #syncTaskbar(tasks: readonly NavTreeItem[]): void {
    if (this.#focusTask) {
      this.#focusTask = false;
      this.#root.querySelector<HTMLElement>('.task-button[tabindex="0"]')?.focus();
    }

    const shown = `${this.active}\n${tasks.map((task) => task.id).join('\n')}`;

    if (shown !== this.#shownTasks) {
      this.#shownTasks = shown;

      const active = this.#root.querySelector<HTMLElement>('.task[data-active]');

      if (active !== null && typeof active.scrollIntoView === 'function') {
        active.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }
  }

  #setDrawer(open: boolean): void {
    if (open !== this.#drawerOpen) {
      this.#drawerOpen = open;
      this.#render();
    }
  }

  // The drawer is a modal dialog: opened and closed after the render, by its state.
  #syncDrawer(): void {
    const drawer = this.#root.querySelector<HTMLDialogElement>('.drawer');

    if (drawer === null || typeof drawer.showModal !== 'function' || !drawer.isConnected) {
      return;
    }

    if (this.#drawerOpen && !drawer.open) {
      drawer.showModal();
    } else if (!this.#drawerOpen && drawer.open) {
      drawer.close();
    }
  }

  #render(): void {
    const text = createLocalizer(this.#link.i18n);
    const start = this.startPage && this.active === '';
    const layout = this.#narrow ? 'narrow' : this.nav;

    // The open items of the taskbar; none in the narrow layout.
    const tasks = layout === 'narrow'
      ? []
      : this.#open.flatMap((id) => this.#items.find((item) => item.id === id) ?? []);

    const content = (
      <div class="main" key="main">
        <div class="content" key="content">
          {start ? this.#startPage(text) : null}
          <slot hidden={start} />
        </div>
        {tasks.length === 0 ? null : this.#taskbar(tasks, text)}
      </div>
    );

    render(
      <div class="frame" data-layout={layout}>
        {layout === 'top' ? this.#topBar() : layout === 'side' ? this.#sidebar(text, false) : this.#head(text)}
        {content}
        {layout === 'narrow'
          ? (
            <dialog
              class="drawer"
              key="drawer"
              aria-label={text('cockpitNavigation', null)}
              onclose={() => this.#setDrawer(false)}
              onclick={(event: MouseEvent) => {
                // A click on the backdrop (the dialog itself, not what is in it).
                if (event.target === event.currentTarget) {
                  this.#setDrawer(false);
                }
              }}
            >
              {this.#drawerOpen ? this.#sidebar(text, true) : null}
            </dialog>
          )
          : null}
      </div>,
      this.#root,
    );

    this.#syncDrawer();
    this.#syncTaskbar(tasks);
  }

  // The taskbar: a task per open item (its icon, else its initials; its label; a close button), in this package's
  // context menu (the right click, the ContextMenu key and Shift+F10 on a task: `taskMenuOf`). A toolbar with one tab
  // stop: the active task's, else the first's.
  #taskbar(tasks: readonly NavTreeItem[], text: Localizer): VElement {
    const stop = tasks.some((task) => task.id === this.active) ? this.active : tasks[0]!.id;

    return (
      <div
        class="taskbar"
        key="taskbar"
        role="toolbar"
        aria-label={text('cockpitOpenItems', null)}
        onkeydown={(event: KeyboardEvent) => this.#taskKey(event)}
      >
        {tasks.map((task) =>
          h(
            contextMenuTag(),
            {
              key: task.id,
              items: taskMenuOf(tasks, task.id, this.active, text, (ids) => {
                for (const id of ids) {
                  this.#close(id);
                }
              }),
            },
            <div class="task" data-active={task.id === this.active ? '' : undefined}>
              <button
                class="task-button"
                type="button"
                title={task.label}
                data-id={task.id}
                tabindex={task.id === stop ? '0' : '-1'}
                aria-current={task.id === this.active ? 'page' : undefined}
                onclick={() => this.#go(task.id, task.href)}
                onauxclick={(event: MouseEvent) => {
                  // A middle click closes the task.
                  if (event.button === 1) {
                    event.preventDefault();
                    this.#close(task.id);
                  }
                }}
              >
                {task.icon === undefined
                  ? <span class="task-initials" aria-hidden="true">{initialsOf(task.label)}</span>
                  : <span class="task-icon" style={`mask-image: ${task.icon}`} aria-hidden="true" />}
                <span class="task-label">{task.label}</span>
              </button>
              <button
                class="task-close"
                type="button"
                tabindex="-1"
                aria-label={text('cockpitClose', { label: task.label })}
                onclick={() => this.#close(task.id)}
              >
                <span class="action-icon" data-icon="close" aria-hidden="true" />
              </button>
            </div>,
          )
        )}
      </div>
    );
  }

  // The top bar, with the app's slots passed on to it.
  #topBar(): VElement {
    return h(
      topBarTag(),
      {
        class: 'bar',
        key: 'top',
        headline: this.headline,
        subheadline: this.subheadline,
        active: this.active,
        startHref: this.startPage ? this.startHref : '',
        items: this.#items,
        folders: this.#folders,
        groups: this.#groups,
        actions: this.#actions,
        user: this.#user,
        userMenu: this.#userMenu,
      },
      // With the default logo: an assigned slot hides the bar's own fallback, also when it is empty.
      <slot name="logo" slot="logo">
        <span class="default-logo" />
      </slot>,
      <slot name="end" slot="end" />,
    );
  }

  // The narrow layout's head line: the button of the drawer, the app's name, and what is pinned (`pinned`): the
  // groups (a menu of their items each), the actions and the user.
  #head(text: Localizer): VElement {
    const user = this.#user;

    const pinned = [
      ...this.#groups.filter((group) => group.pinned === true).map((group) => this.#pinnedGroup(group)),
      ...this.#actions.filter((action) => action.pinned === true).map((action) => this.#action(action, 'bottom-end')),
      user?.pinned === true ? this.#pinnedUser(user, text) : null,
    ];

    return (
      <header class="head" key="head">
        {h(
          buttonTag(),
          {
            class: 'icon-button',
            type: 'button',
            variant: 'subtle',
            'aria-label': text('cockpitOpenNavigation', null),
            'aria-expanded': String(this.#drawerOpen),
            onclick: () => this.#setDrawer(true),
          },
          <span class="action-icon" data-icon="menu" aria-hidden="true" />,
        )}
        {this.startPage
          ? (
            <button class="head-title" type="button" onclick={() => this.#go('', this.startHref)}>
              {this.headline}
            </button>
          )
          : <span class="head-title">{this.headline}</span>}
        <div class="head-pinned">{pinned}</div>
      </header>
    );
  }

  // A pinned group in the head line: its icon (else its name's initials), and a menu of its items: those without a
  // folder first, then a section per folder. None for a group without items.
  #pinnedGroup(group: NavTreeGroup): VElement | null {
    const items = this.#items.filter((item) => item.group === group.name);

    if (items.length === 0) {
      return null;
    }

    const { loose, folders } = foldersOf(items);

    const entriesOf = (list: readonly NavTreeItem[]): MenuItem[] =>
      list.map((item) => ({
        label: item.label,
        ...(item.icon === undefined ? {} : { icon: item.icon }),
        onSelect: () => this.#go(item.id, item.href),
      }));

    const menu: MenuSection[] = [
      ...(loose.length === 0 ? [] : [{ items: entriesOf(loose) }]),
      ...folders.map((folder) => ({ label: folder.name, items: entriesOf(folder.items) })),
    ];

    return h(
      menuButtonTag(),
      {
        key: `group-${group.name}`,
        class: 'action pinned-group',
        variant: 'subtle',
        placement: 'bottom-end',
        chevronless: true,
        title: group.name,
        'aria-label': group.name,
        items: menu,
      },
      group.icon === undefined
        ? <span class="pinned-initials" aria-hidden="true">{initialsOf(group.name)}</span>
        : <span class="action-icon" style={`mask-image: ${group.icon}`} aria-hidden="true" />,
    );
  }

  // The pinned user in the head line: only the avatar; with a menu a button that opens it.
  #pinnedUser(user: TopBarUser, text: Localizer): VElement {
    const avatar = user.avatar === undefined
      ? <span class="avatar" aria-hidden="true">{initialsOf(user.name)}</span>
      : <img class="avatar" src={user.avatar} alt="" />;

    return this.#userMenu.length === 0
      ? <span class="pinned-user" title={user.name}>{avatar}</span>
      : h(
        menuButtonTag(),
        {
          key: 'user',
          class: 'pinned-user',
          variant: 'subtle',
          placement: 'bottom-end',
          chevronless: true,
          title: user.name,
          'aria-label': text('topBarAccount', { name: user.name }),
          items: userMenuOf(user, this.#userMenu),
        },
        avatar,
      );
  }

  // The sidebar (`nav="side"`, and the drawer's content): the brand, the nav tree, the app's slot `end`, and a foot
  // with the user and the actions.
  #sidebar(text: Localizer, drawer: boolean): VElement {
    // What is pinned is in the narrow layout's head line, not in its drawer.
    const user = drawer && this.#user?.pinned === true ? null : this.#user;
    const actions = drawer ? this.#actions.filter((action) => action.pinned !== true) : this.#actions;

    const brand = [
      <span class="logo" aria-hidden="true">
        <slot name="logo">
          <span class="default-logo" />
        </slot>
      </span>,
      <span class="brand-text">
        <span class="title">{this.headline}</span>
        {this.subheadline === '' ? null : <span class="subtitle">{this.subheadline}</span>}
      </span>,
    ];

    const close = drawer
      ? h(
        buttonTag(),
        {
          class: 'icon-button',
          type: 'button',
          variant: 'subtle',
          'aria-label': text('cockpitCloseNavigation', null),
          onclick: () => this.#setDrawer(false),
        },
        <span class="action-icon" data-icon="close" aria-hidden="true" />,
      )
      : null;

    return (
      <aside class="sidebar" key="sidebar">
        <div class="brand" hidden={this.headline === '' && !drawer}>
          {this.startPage
            ? (
              <button class="brand-button" type="button" onclick={() => this.#go('', this.startHref)}>
                {brand}
              </button>
            )
            : brand}
          {close}
        </div>
        <nav class="nav" aria-label={text('cockpitNavigation', null)}>
          {h(navTreeTag(), {
            class: 'tree',
            active: this.active,
            items: this.#items,
            folders: this.#folders,
            // The open items: a dot after their labels.
            marked: this.#open,
          })}
        </nav>
        <div class="sidebar-end" data-filled={this.#hasEnd ? '' : undefined}>
          <slot
            name="end"
            onslotchange={(event: Event) => {
              this.#hasEnd = isFilled(event.target as HTMLSlotElement);
              this.#render();
            }}
          />
        </div>
        {user === null && actions.length === 0 ? null : (
          <div class="sidebar-foot">
            {user === null ? null : this.#userRow(user, text)}
            <div class="actions">{actions.map((action) => this.#action(action, 'top-end'))}</div>
          </div>
        )}
      </aside>
    );
  }

  // The user's row: the avatar, the name and the second line; with a menu a button that opens it above.
  #userRow(user: TopBarUser, text: Localizer): VElement {
    const content = [
      user.avatar === undefined
        ? <span class="avatar" aria-hidden="true">{initialsOf(user.name)}</span>
        : <img class="avatar" src={user.avatar} alt="" />,
      <span class="user-text">
        <span class="user-name">{user.name}</span>
        {user.detail === undefined ? null : <span class="user-detail">{user.detail}</span>}
      </span>,
    ];

    return this.#userMenu.length === 0 ? <div class="user">{content}</div> : h(
      menuButtonTag(),
      {
        class: 'user',
        variant: 'subtle',
        placement: 'top-start',
        chevronless: true,
        'aria-label': text('topBarAccount', { name: user.name }),
        items: userMenuOf(user, this.#userMenu),
      },
      ...content,
    );
  }

  #action(action: TopBarAction, placement: MenuPlacement): VElement {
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
      : h(menuButtonTag(), { ...props, placement, chevronless: true, items: action.menu }, icon);
  }

  // The sections of the start page whose items match the filter (every word in the label, the description, the group
  // or the folder).
  #startSections(): StartSection[] {
    const words = this.#filter.toLowerCase().split(/\s+/).filter((word) => word !== '');

    const matches = (item: NavTreeItem) => {
      const hay = [item.label, item.description, item.group, item.folder].join(' ').toLowerCase();

      return words.every((word) => hay.includes(word));
    };

    return groupsOf(this.#items)
      .flatMap((group): StartSection[] => {
        const { loose, folders } = foldersOf(group.items);

        return [
          { key: `group:${group.name}`, label: group.name, icon: undefined, items: loose },
          ...folders.map((folder) => ({
            key: `folder:${group.name}/${folder.name}`,
            label: folder.name,
            icon: this.#folders.find((each) => each.name === folder.name && (each.group ?? '') === group.name)?.icon,
            items: folder.items,
          })),
        ];
      })
      .map((section) => ({ ...section, items: section.items.filter(matches) }))
      .filter((section) => section.items.length > 0);
  }

  // The start page: the title and the filter, then the items as cards by folder. Enter in the filter opens the first
  // card, Escape clears it, Down goes to the first card.
  #startPage(text: Localizer): VElement {
    const sections = this.#startSections();
    const firstCard = () => this.#root.querySelector<HTMLElement>('.card');

    return (
      <div class="start" key="start">
        <div class="start-top">
          <div>
            <h1 class="start-title">{this.headline}</h1>
            {this.subheadline === '' ? null : <p class="start-subtitle">{this.subheadline}</p>}
          </div>
          {h(textFieldTag(), {
            class: 'start-filter',
            label: text('cockpitFilter', null),
            placeholder: text('cockpitFilter', null),
            clearable: true,
            value: this.#filter,
            oninput: (event: Event) => {
              this.#filter = (event.currentTarget as TextFieldElement).value;
              this.#render();
            },
            onkeydown: (event: KeyboardEvent) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                firstCard()?.click();
              } else if (event.key === 'Escape' && this.#filter !== '') {
                event.preventDefault();
                this.#filter = '';
                this.#render();
              } else if (event.key === 'ArrowDown') {
                event.preventDefault();
                firstCard()?.focus();
              }
            },
          })}
        </div>
        {sections.length === 0 ? <p class="start-empty" role="status">{text('cockpitNoMatches', null)}</p> : null}
        {sections.map((section) => (
          <section class="start-section" key={section.key}>
            {section.label === '' ? null : (
              <h2 class="start-heading">
                {section.icon === undefined
                  ? null
                  : <span class="icon" style={`mask-image: ${section.icon}`} aria-hidden="true" />}
                <span>{section.label}</span>
              </h2>
            )}
            <ul class="cards">
              {section.items.map((item) => (
                <li key={item.id}>
                  <button class="card" type="button" onclick={() => this.#go(item.id, item.href)}>
                    <span class="card-icon" data-icon={item.icon === undefined ? undefined : ''} aria-hidden="true">
                      {item.icon === undefined
                        ? initialsOf(item.label)
                        : <span class="icon" style={`mask-image: ${item.icon}`} />}
                    </span>
                    <span class="card-text">
                      <span class="card-label">{item.label}</span>
                      {item.description === undefined
                        ? null
                        : <span class="card-description">{item.description}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    );
  }
}
