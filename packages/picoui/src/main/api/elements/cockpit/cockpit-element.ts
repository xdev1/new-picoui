import type { IconContent } from '../../common/icon.js';
import type { MenuEntry } from '../../common/menu.js';
import type { NavTreeFolder, NavTreeGroup, NavTreeItem } from '../nav-tree/nav-tree-element.js';
import type { TopBarAction, TopBarUser } from '../top-bar/top-bar-element.js';

export type { CockpitCloseDetail, CockpitElement, CockpitNav, CockpitPage };

/**
 * The frame of an app: its navigation (a top bar, or a sidebar with a nav tree; narrow, a drawer),
 * the app's content, a start page of the items as cards, and a taskbar of the open items.
 *
 * @tagname ui-cockpit
 * @slot - The app's content.
 * @slot logo - Before the headline, in place of the default logo.
 * @slot end - The app's own in the navigation: in the top bar before the actions, in the sidebar
 *   above its foot.
 * @slot user-menu-header - On top of the user's menu, in place of the avatar, the name and the
 *   detail: only to look at (no buttons, no links).
 * @slot start-page - The app's own start page, in place of the cards; it shows like them, with
 *   `startPage` while no item is active.
 * @fires {CustomEvent<NavTreeNavigateDetail>} navigate - The user chose an item, a card, a task or
 *   the entry "Home" (its id `''`); not canceled, the `href` is opened by script.
 * @fires {CustomEvent<CockpitCloseDetail>} close - The user closed a task (`detail.id`); the app
 *   removes it from `open`.
 */
declare class CockpitElement extends HTMLElement {
  /**
   * The app's name, in the navigation and as the start page's title; `''`: none.
   *
   * @default ''
   * @attr headline
   * @reflect
   */
  headline: string;

  /**
   * Beside or below the app's name, muted; the start page's second line.
   *
   * @default ''
   * @attr subheadline
   * @reflect
   */
  subheadline: string;

  /**
   * The navigation: the nav tree's items, also the start page's cards.
   *
   * @default []
   */
  items: readonly NavTreeItem[];

  /**
   * The folders' icons and menus, by their name and group.
   *
   * @default []
   */
  folders: readonly NavTreeFolder[];

  /**
   * The groups' icons, by their name; `pinned`: at the narrow head line's end.
   *
   * @default []
   */
  groups: readonly NavTreeGroup[];

  /**
   * The id of the active item; `''`: none (with `startPage`: the start page shows). The cockpit
   * never changes it itself.
   *
   * @default ''
   * @attr active
   * @reflect
   */
  active: string;

  /**
   * The navigation: a top bar over the content, or a sidebar beside it; narrower than 720px always
   * a drawer.
   *
   * @default 'top'
   * @attr nav
   * @reflect
   */
  nav: CockpitNav;

  /**
   * The start page: while no item is active, the items as cards (with a filter) in place of the
   * app's content, or the app's own (the slot `start-page`); the navigation's first entry, "Home",
   * leads to it.
   *
   * @default false
   * @attr start-page
   * @reflect
   */
  startPage: boolean;

  /**
   * Where the navigation's entry "Home" leads, with a start page.
   *
   * @default '#'
   * @attr start-href
   * @reflect
   */
  startHref: string;

  /**
   * The name of the navigation's entry that leads to the start page, in the app's language; `''`:
   * "Home", in the provider's language.
   *
   * @default ''
   * @attr start-label
   * @reflect
   */
  startLabel: string;

  /**
   * The icon of the navigation's entry that leads to the start page; `''`: a house.
   *
   * @default ''
   * @attr start-icon
   * @reflect
   */
  startIcon: IconContent;

  /**
   * The icon buttons of the navigation (the top bar's); `pinned`: at the narrow head line's end.
   *
   * @default []
   */
  actions: readonly TopBarAction[];

  /**
   * The signed-in user; `null`: none.
   *
   * @default null
   */
  user: TopBarUser | null;

  /**
   * The menu of the user.
   *
   * @default []
   */
  userMenu: readonly MenuEntry[];

  /**
   * The ids of the open items and pages, in the taskbar's order; `[]`: no taskbar. The app's: it
   * adds what it opened, and removes one on `close`.
   *
   * @default []
   */
  open: readonly string[];

  /**
   * The pages that are no items of the navigation (the app's settings): not in the navigation and
   * not on the start page, but tasks of the taskbar while `open` has their ids.
   *
   * @default []
   */
  pages: readonly CockpitPage[];
}

/** A page that is no item of the navigation, for its task of the taskbar. */
type CockpitPage = {
  id: string;
  label: string;
  href: string;
  /** In the accent; without one, the label's initials. */
  icon?: IconContent;
};

/** The detail of the cockpit's `close`: the open item whose task is to be closed. */
type CockpitCloseDetail = {
  id: string;
};

/**
 * Where the cockpit shows its navigation: `top` (the default) a top bar over the content, `side` a
 * sidebar beside it.
 */
type CockpitNav = 'top' | 'side';
