/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type {
  CockpitCloseDetail,
  CockpitNav,
  IconContent,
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
import { svgUrl } from '../nav-tree/styles.js';
import { Icon } from '../shared/app-content.js';
import { component, createHost } from '../shared/component.js';
import { isFilled } from '../shared/elements.js';
import { createRegistry } from '../shared/registry.js';
import { createLocalizer } from '../shared/texts.js';
import { constant } from '../shared/utils.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';
import { TextFieldElement } from '../text-field/text-field-element.js';
import { TopBarElement } from '../top-bar/top-bar-element.js';
import { initialsOf, userMenuOf } from '../top-bar/user.js';
import { cockpitStyles } from './styles.js';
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
type StartSection = { key: string; label: string; icon: IconContent | undefined; items: readonly NavTreeItem[] };

type Localizer = ReturnType<typeof createLocalizer>;

// The icon of the navigation's entry of the start page: Tabler's `home` (MIT), as a CSS image.
const homeIcon = svgUrl(
  `<path d='M5 12H3l9-9 9 9h-2M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7M9 21v-6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6'/>`,
  '1.75',
);

/**
 * The frame of an app: its navigation (a top bar, or a sidebar with a nav tree; in a narrow window a drawer), the
 * app's content (the default slot) beside it, and a start page of the navigation's items as cards. One set of data
 * for all of them (`items`, `folders`, `groups`, `active`; `actions`, `user`, `userMenu`).
 *
 * It fills its container (the app gives the height, e.g. `100dvh`); only the content scrolls. It never changes
 * `active` itself: a click on an item, a card or a task (buttons, not links) fires the cancelable
 * `navigate` (`NavTreeNavigateDetail`, bubbling, composed; the entry "Home" of the start page with the id `''`), which the app's router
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
 */
class CockpitElement extends component({
  description:
    'The frame of an app: its navigation (a top bar, or a sidebar with a nav tree; narrow, a drawer), the app\'s content, a start page of the items as cards, and a taskbar of the open items.',
  props: {
    headline: {
      type: String,
      default: '',
      attr: { reflected: true },
      description: 'The app\'s name, in the navigation and as the start page\'s title; `\'\'`: none.',
    },
    subheadline: {
      type: String,
      default: '',
      attr: { reflected: true },
      description: 'Beside or below the app\'s name, muted; the start page\'s second line.',
    },
    items: {
      type: Array,
      default: [] as readonly NavTreeItem[],
      description: 'The navigation: the nav tree\'s items, also the start page\'s cards.',
    },
    folders: {
      type: Array,
      default: [] as readonly NavTreeFolder[],
      description: 'The folders\' icons and menus, by their name and group.',
    },
    groups: {
      type: Array,
      default: [] as readonly NavTreeGroup[],
      description: 'The groups\' icons, by their name; `pinned`: at the narrow head line\'s end.',
    },
    active: {
      type: String,
      default: '',
      attr: { reflected: true },
      description:
        'The id of the active item; `\'\'`: none (with `startPage`: the start page shows). The cockpit never changes it itself.',
    },
    nav: {
      type: String,
      default: 'top' as CockpitNav,
      check: (value) => NAVS.includes(value),
      attr: { reflected: true },
      description:
        'The navigation: a top bar over the content, or a sidebar beside it; narrower than 720px always a drawer.',
    },
    startPage: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description:
        'The start page: while no item is active, the items as cards (with a filter) in place of the app\'s content, or the app\'s own (the slot `start-page`); the navigation\'s first entry, "Home", leads to it.',
    },
    startHref: {
      type: String,
      default: '#',
      attr: { reflected: true },
      description: 'Where the navigation\'s entry "Home" leads, with a start page.',
    },
    actions: {
      type: Array,
      default: [] as readonly TopBarAction[],
      description: 'The icon buttons of the navigation (the top bar\'s); `pinned`: at the narrow head line\'s end.',
    },
    user: {
      type: Object,
      default: null as TopBarUser | null,
      description: 'The signed-in user; `null`: none.',
    },
    userMenu: {
      type: Array,
      default: [] as readonly MenuEntry[],
      description: 'The menu of the user.',
    },
    open: {
      type: Array,
      default: [] as readonly string[],
      description:
        'The ids of the open items, in the taskbar\'s order; `[]`: no taskbar. The app\'s: it adds an item it opened, and removes one on `close`.',
    },
  },
  styles: cockpitStyles,
  slots: {
    '': 'The app\'s content.',
    'logo': 'Before the headline, in place of the default logo.',
    'end': 'The app\'s own in the navigation: in the top bar before the actions, in the sidebar above its foot.',
    'start-page':
      'The app\'s own start page, in place of the cards; it shows like them, with `startPage` while no item is active.',
  },
  events: {
    navigate: {
      type: CustomEvent<NavTreeNavigateDetail>,
      description:
        'The user chose an item, a card, a task or the entry "Home" (its id `\'\'`); not canceled, the `href` is opened by script.',
    },
    close: {
      type: CustomEvent<CockpitCloseDetail>,
      description: 'The user closed a task (`detail.id`); the app removes it from `open`.',
    },
  },
}) {
  readonly #host = createHost(this, () => this.#render());

  readonly #resizes: ResizeObserver | undefined;

  // The tasks of the last render, and the active item it showed.
  #tasks: readonly NavTreeItem[] = [];

  #shownActive = '';

  // The navigation's items with the start page's entry, and what they were made from.
  #startNav: { items: readonly NavTreeItem[]; label: string; href: string; all: readonly NavTreeItem[] } | undefined;

  // The taskbar's state: the focus is to go to the task with the tab stop after the next render, and the tasks and
  // the active one of the last render.
  #focusTask = false;

  #shownTasks = '';

  #narrow = false;

  #drawerOpen = false;

  #filter = '';

  #hasEnd = false;

  constructor() {
    super();

    this.#resizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(([entry]) => {
      const narrow = (entry?.contentRect.width ?? Infinity) < NARROW;

      if (narrow !== this.#narrow) {
        this.#narrow = narrow;
        this.#drawerOpen = false;
        this.#host.requestUpdate();
      }
    });

    // A choice in the navigation closes the drawer.
    this.addEventListener('navigate', () => {
      if (this.#drawerOpen) {
        this.#drawerOpen = false;
        this.#host.requestUpdate();
      }
    });

    this.#host.addController({
      hostConnected: () => this.#resizes?.observe(this),
      hostDisconnected: () => this.#resizes?.disconnect(),
      hostUpdated: () => {
        this.#syncDrawer();
        this.#syncTaskbar(this.#tasks);
      },
    });
  }

  // The navigation's items: with a start page, an entry "Home" first, an item without a group whose id is `''`, the
  // start page's: it is the current one while no item is active, and its click fires `navigate` with that id. The
  // same array while nothing of it changed, so the navigation's elements see no new items.
  #navItems(text: Localizer): readonly NavTreeItem[] {
    if (!this.startPage) {
      return this.items;
    }

    const label = text('cockpitStart', null);
    const made = this.#startNav;

    if (made?.items === this.items && made.label === label && made.href === this.startHref) {
      return made.all;
    }

    const all = [{ id: '', label, href: this.startHref, icon: homeIcon }, ...this.items];

    this.#startNav = { items: this.items, label, href: this.startHref, all };

    return all;
  }

  // A click on a card or a task (buttons, not links: no URL in the browser's status line) fires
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

    const closing = this.shadowRoot!.activeElement?.closest('.taskbar') != null;
    const open = this.open;

    this.dispatchEvent(new CustomEvent('close', { detail, bubbles: true, composed: true }));

    // The app set `open` while the event was dispatched: the focus stays in the taskbar.
    this.#focusTask ||= closing && this.open !== open;
  }

  // The taskbar's keys: Left and Right (the other way round right-to-left), Home and End move between the tasks,
  // Delete closes the focused one.
  #taskKey(event: KeyboardEvent): void {
    const links = [...this.shadowRoot!.querySelectorAll<HTMLElement>('.task-button')];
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
      this.shadowRoot!.querySelector<HTMLElement>('.task-button[tabindex="0"]')?.focus();
    }

    const shown = `${this.active}\n${tasks.map((task) => task.id).join('\n')}`;

    if (shown !== this.#shownTasks) {
      this.#shownTasks = shown;

      const active = this.shadowRoot!.querySelector<HTMLElement>('.task[data-active]');

      if (active !== null && typeof active.scrollIntoView === 'function') {
        active.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }
  }

  #setDrawer(open: boolean): void {
    if (open !== this.#drawerOpen) {
      this.#drawerOpen = open;
      this.#host.requestUpdate();
    }
  }

  // The drawer is a modal dialog: opened and closed after the render, by its state.
  #syncDrawer(): void {
    const drawer = this.shadowRoot!.querySelector<HTMLDialogElement>('.drawer');

    if (drawer === null || typeof drawer.showModal !== 'function' || !drawer.isConnected) {
      return;
    }

    if (this.#drawerOpen && !drawer.open) {
      drawer.showModal();
    } else if (!this.#drawerOpen && drawer.open) {
      drawer.close();
    }
  }

  #render(): VElement {
    // An item was opened: the start page's filter starts empty the next time.
    if (this.active !== this.#shownActive) {
      this.#shownActive = this.active;

      if (this.active !== '') {
        this.#filter = '';
      }
    }

    const text = createLocalizer(this.#host.i18n);
    const start = this.startPage && this.active === '';
    // The app's own start page, in place of the cards; read here, so the cards never show before it.
    const ownStart = this.querySelector(':scope > [slot="start-page"]') !== null;
    const layout = this.#narrow ? 'narrow' : this.nav;

    // The open items of the taskbar; none in the narrow layout.
    const tasks = layout === 'narrow'
      ? []
      : this.open.flatMap((id) => this.items.find((item) => item.id === id) ?? []);

    const content = (
      <div class="main" key="main">
        <div class="content" key="content">
          {start && !ownStart ? this.#startPage(text) : null}
          <slot name="start-page" hidden={!start} onslotchange={() => this.#host.requestUpdate()} />
          <slot hidden={start} />
        </div>
        {tasks.length === 0 ? null : this.#taskbar(tasks, text)}
      </div>
    );

    this.#tasks = tasks;

    return (
      <div class="frame" data-layout={layout}>
        {layout === 'top' ? this.#topBar(text) : layout === 'side' ? this.#sidebar(text, false) : this.#head(text)}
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
      </div>
    );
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
                  : <Icon class="task-icon" icon={task.icon} />}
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
  #topBar(text: Localizer): VElement {
    return h(
      topBarTag(),
      {
        class: 'bar',
        key: 'top',
        headline: this.headline,
        subheadline: this.subheadline,
        active: this.active,
        items: this.#navItems(text),
        folders: this.folders,
        groups: this.groups,
        actions: this.actions,
        user: this.user,
        userMenu: this.userMenu,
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
    const user = this.user;

    const pinned = [
      ...this.groups.filter((group) => group.pinned === true).map((group) => this.#pinnedGroup(group)),
      ...this.actions.filter((action) => action.pinned === true).map((action) => this.#action(action, 'bottom-end')),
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
        <span class="head-title">{this.headline}</span>
        <div class="head-pinned">{pinned}</div>
      </header>
    );
  }

  // A pinned group in the head line: its icon (else its name's initials), and a menu of its items: those without a
  // folder first, then a section per folder. None for a group without items.
  #pinnedGroup(group: NavTreeGroup): VElement | null {
    const items = this.items.filter((item) => item.group === group.name);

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
        : <Icon class="action-icon" icon={group.icon} />,
    );
  }

  // The pinned user in the head line: only the avatar; with a menu a button that opens it.
  #pinnedUser(user: TopBarUser, text: Localizer): VElement {
    const avatar = user.avatar === undefined
      ? <span class="avatar" aria-hidden="true">{initialsOf(user.name)}</span>
      : <img class="avatar" src={user.avatar} alt="" />;

    return this.userMenu.length === 0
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
          items: userMenuOf(user, this.userMenu),
        },
        avatar,
      );
  }

  // The sidebar (`nav="side"`, and the drawer's content): the brand, the nav tree, the app's slot `end`, and a foot
  // with the user and the actions.
  #sidebar(text: Localizer, drawer: boolean): VElement {
    // What is pinned is in the narrow layout's head line, not in its drawer.
    const user = drawer && this.user?.pinned === true ? null : this.user;
    const actions = drawer ? this.actions.filter((action) => action.pinned !== true) : this.actions;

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
          {brand}
          {close}
        </div>
        <nav class="nav" aria-label={text('cockpitNavigation', null)}>
          {h(navTreeTag(), {
            class: 'tree',
            active: this.active,
            items: this.#navItems(text),
            folders: this.folders,
            // The open items: a dot after their labels.
            marked: this.open,
          })}
        </nav>
        <div class="sidebar-end" data-filled={this.#hasEnd ? '' : undefined}>
          <slot
            name="end"
            onslotchange={(event: Event) => {
              this.#hasEnd = isFilled(event.target as HTMLSlotElement);
              this.#host.requestUpdate();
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

    return this.userMenu.length === 0 ? <div class="user">{content}</div> : h(
      menuButtonTag(),
      {
        class: 'user',
        variant: 'subtle',
        placement: 'top-start',
        chevronless: true,
        'aria-label': text('topBarAccount', { name: user.name }),
        items: userMenuOf(user, this.userMenu),
      },
      ...content,
    );
  }

  #action(action: TopBarAction, placement: MenuPlacement): VElement {
    const icon = <Icon class="action-icon" icon={action.icon} />;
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

    return groupsOf(this.items)
      .flatMap((group): StartSection[] => {
        const { loose, folders } = foldersOf(group.items);

        return [
          { key: `group:${group.name}`, label: group.name, icon: undefined, items: loose },
          ...folders.map((folder) => ({
            key: `folder:${group.name}/${folder.name}`,
            label: folder.name,
            icon: this.folders.find((each) => each.name === folder.name && (each.group ?? '') === group.name)?.icon,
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
    const firstCard = () => this.shadowRoot!.querySelector<HTMLElement>('.card');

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
              this.#host.requestUpdate();
            },
            onkeydown: (event: KeyboardEvent) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                firstCard()?.click();
              } else if (event.key === 'Escape' && this.#filter !== '') {
                event.preventDefault();
                this.#filter = '';
                this.#host.requestUpdate();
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
                  : <Icon class="icon" icon={section.icon} />}
                <span class="start-heading-label">{section.label}</span>
              </h2>
            )}
            <ul class="cards">
              {section.items.map((item) => (
                <li key={item.id}>
                  <button class="card" type="button" onclick={() => this.#go(item.id, item.href)}>
                    <span class="card-icon" data-icon={item.icon === undefined ? undefined : ''} aria-hidden="true">
                      {item.icon === undefined
                        ? initialsOf(item.label)
                        : <Icon class="icon" icon={item.icon} />}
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
