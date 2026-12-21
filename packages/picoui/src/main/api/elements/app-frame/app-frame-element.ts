import type { IconContent } from '../../common/icon.js';

export type {
  AppFrameCrumb,
  AppFrameElement,
  AppFrameFolder,
  AppFrameLink,
  AppFrameModule,
  AppFrameNavigateDetail,
  AppFrameStep,
};

/**
 * The frame of one app: its header (the icon, the title, the modules as tabs, Back and Forward, the
 * breadcrumb) and the app's content below it.
 *
 * @tagname ui-app-frame
 * @slot - The app's content, below the header; it fills the rest and scrolls itself.
 * @slot icon - The app's icon, in the accent before the title.
 * @slot end - At the end of the header's line, before Back and Forward (a user menu).
 * @slot crumb-<index> - In place of the label of the crumb at that index (a name that is loaded).
 * @fires {CustomEvent<AppFrameNavigateDetail>} navigate - The user chose a module, a crumb, "Home"
 *   or an entry of the switcher (`detail.href`); not canceled, it is opened by script.
 * @fires {Event} back - The user clicked Back; not canceled, a step back in the browser's history.
 * @fires {Event} forward - The user clicked Forward; not canceled, a step forward in the browser's
 *   history.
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
