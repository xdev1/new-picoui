import type { IconContent } from '../../common/icon.js';
import type { MenuEntry } from '../../common/menu.js';
import type { TopBarUser } from '../top-bar/top-bar-element.js';

export type {
  AppFrameCrumb,
  AppFrameElement,
  AppFrameFolder,
  AppFrameLink,
  AppFrameModule,
  AppFrameNav,
  AppFrameNavigateDetail,
  AppFrameStep,
};

/**
 * The frame of one app: its header (the icon, the title, the modules as tabs, Back and Forward, the
 * breadcrumb) and the app's content below it; with `nav="tree"` the icon, the title and the modules
 * in a column at its start.
 *
 * @tagname ui-app-frame
 * @slot - The app's content, below the header; it fills the rest and scrolls itself.
 * @slot icon - The app's icon, before the title: on the accent, in the column in the text color.
 * @slot end - At the end of the header's line, before Back and Forward (a user menu).
 * @slot user-menu-header - In place of the avatar, name and detail on top of the user's menu.
 * @csspart divider - The open column's edge, which resizes it.
 * @csspart close - The close button of `closable`.
 * @csspart side - The column of the modules at the frame's start (`nav="tree"`), also as a rail.
 * @slot crumb-<index> - In place of the label of the crumb at that index (a name that is loaded).
 * @fires {CustomEvent<AppFrameNavigateDetail>} navigate - The user chose a module, a crumb, "Home"
 *   or an entry of the switcher (`detail.href`); not canceled, it is opened by script.
 * @fires {Event} back - The user clicked Back; not canceled, a step back in the browser's history.
 * @fires {Event} forward - The user clicked Forward; not canceled, a step forward in the browser's
 *   history.
 * @fires {Event} resize - The user changed the column's width (`sidebarWidth`); not bubbling.
 * @fires {Event} close - The user clicked the close button of `closable`; the frame does nothing
 *   itself. Not bubbling.
 * @fires {Event} toggle - The user collapsed or expanded the column of `nav="tree"` (`collapsed`
 *   is set already).
 */
declare class AppFrameElement extends HTMLElement {
  /**
   * The app's title, after its icon; `''`: none.
   *
   * @default ''
   * @attr heading
   * @reflect
   */
  heading: string;

  /**
   * The id of the current module (a link, also one of a folder); `''`: none.
   *
   * @default ''
   * @attr active
   * @reflect
   */
  active: string;

  /**
   * Where "Home", the breadcrumb's first entry, leads.
   *
   * @default '/'
   * @attr home-href
   * @reflect
   */
  homeHref: string;

  /**
   * No breadcrumb below the header's line: for an app without pages below its modules.
   *
   * @default false
   * @attr hide-breadcrumb
   * @reflect
   */
  hideBreadcrumb: boolean;

  /**
   * A short text below the title, in the open column of `nav="tree"` and `auto` only; `''`: none.
   *
   * @default ''
   * @attr subheading
   * @reflect
   */
  subheading: string;

  /**
   * Where the modules are: `tabs` in the header's line; `tree` in a column at the frame's start,
   * with the icon and the title on top and the button that collapses it at their end (the header's
   * line then starts with the breadcrumb). By the frame's own width: below `64em` the column is a
   * rail, below `45em` it goes (the tabs' narrow header). `rail`: always the rail (from `45em`),
   * the title before the breadcrumb. Three lines on top of a rail that always is one open it over
   * the content, with the modules' names, until a choice, Escape or a press outside; such a rail
   * does not show the app's icon. `auto`: the column where it fits open (from `64em`), else the
   * tabs.
   *
   * @default 'tabs'
   * @attr nav
   * @reflect
   */
  nav: AppFrameNav;

  /**
   * With `nav="tree"` and `auto`: the column as a rail of the modules' icons. Its button
   * switches it (then `toggle`); the app keeps it.
   *
   * @default false
   * @attr collapsed
   * @reflect
   */
  collapsed: boolean;

  /**
   * The width of the open column of `nav="tree"` and `auto`, a CSS length; at least `10em`, at most
   * half of the frame. The user drags the column's edge, moves it with the arrow keys (Home, End:
   * the limits) and puts it back with a double click; then `resize`. The app keeps it.
   *
   * @default '13em'
   * @attr sidebar-width
   * @reflect
   */
  sidebarWidth: string;

  /**
   * The app's modules: tabs of the header's line; a folder is a tab with a menu.
   *
   * @default []
   */
  modules: readonly AppFrameModule[];

  /**
   * The breadcrumb after "Home"; the last one is the current page. `[]`: the app's start page.
   *
   * @default []
   */
  crumbs: readonly AppFrameCrumb[];

  /**
   * The other apps the title switches to, with this one (`activeSwitcherItem`); `[]`: the title is
   * text.
   *
   * @default []
   */
  switcher: readonly AppFrameLink[];

  /**
   * The id of the switcher's entry of this app; `''`: none.
   *
   * @default ''
   * @attr active-switcher-item
   * @reflect
   */
  activeSwitcherItem: string;

  /**
   * The signed-in user: at the foot of the column with the name and the detail, in its rail and, in
   * the layouts without a column, at the end of the header's line the avatar; `null`: none.
   *
   * @default null
   */
  user: TopBarUser | null;

  /**
   * The user's menu; `[]`: the user is no button.
   *
   * @default []
   */
  userMenu: readonly MenuEntry[];

  /**
   * Back in the history is possible (its `page` in the tooltip); `null`: not, the button is
   * disabled. With `back` and `forward` both `null`, neither button.
   *
   * @default null
   */
  back: AppFrameStep | null;

  /**
   * Forward in the history is possible; `null`: not.
   *
   * @default null
   */
  forward: AppFrameStep | null;

  /**
   * A close button at the very end of the header's line, for an app that can be closed where it
   * is shown (a task of a cockpit). A click only fires `close`.
   *
   * @default false
   * @attr closable
   * @reflect
   */
  closable: boolean;
}

/** A crumb after "Home"; the last one is the current page (its `href` is not used). */
type AppFrameCrumb = {
  label: string;
  href?: string;
};

/**
 * A folder of modules: it has no page of its own, its modules are links (two levels at most). A tab
 * with a menu.
 */
type AppFrameFolder = {
  id: string;
  label: string;
  /** In the tab's color. */
  icon?: IconContent;
  children: readonly AppFrameLink[];
};

/** A link of the app frame: a module, or an entry of the title's switcher. */
type AppFrameLink = {
  id: string;
  label: string;
  href: string;
  /** In the link's color. */
  icon?: IconContent;
};

/**
 * Where the app frame's modules are: tabs in the header's line, a tree in a column at its start, a
 * rail of their icons there (`rail`), or by its width (`auto`).
 */
type AppFrameNav = 'tabs' | 'tree' | 'rail' | 'auto';

/** A module of the app: a link, or a folder of links. */
type AppFrameModule = AppFrameLink | AppFrameFolder;

/**
 * The detail of the cancelable `navigate` event (a click on a module, "Home", a crumb, an entry of
 * the switcher): a router cancels it and navigates itself, else the frame opens `href` by script.
 */
type AppFrameNavigateDetail = {
  href: string;
};

/**
 * Back or Forward is possible; `page`, the page it leads to, names it in the tooltip ("Back to …").
 */
type AppFrameStep = {
  page?: string;
};
