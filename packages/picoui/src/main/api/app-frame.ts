export type { AppFrameCrumb, AppFrameFolder, AppFrameLink, AppFrameModule, AppFrameNavigateDetail, AppFrameStep };

/** A link of the app frame: a module, or an entry of the title's switcher. */
type AppFrameLink = {
  id: string;
  label: string;
  href: string;
  /** A CSS image (`url(…)` of an SVG), drawn as a mask in the link's color. */
  icon?: string;
};

/**
 * A folder of modules: it has no page of its own, its modules are links (two levels at most). A tab with a menu.
 */
type AppFrameFolder = {
  id: string;
  label: string;
  /** A CSS image (`url(…)` of an SVG), drawn as a mask in the tab's color. */
  icon?: string;
  children: readonly AppFrameLink[];
};

/** A module of the app: a link, or a folder of links. */
type AppFrameModule = AppFrameLink | AppFrameFolder;

/** A crumb after "Home"; the last one is the current page (its `href` is not used). */
type AppFrameCrumb = {
  label: string;
  href?: string;
};

/** Back or Forward is possible; `page`, the page it leads to, names it in the tooltip ("Back to …"). */
type AppFrameStep = {
  page?: string;
};

/**
 * The detail of the cancelable `navigate` event (a click on a module, "Home", a crumb, an entry of the switcher): a
 * router cancels it and navigates itself, else the frame opens `href` by script.
 */
type AppFrameNavigateDetail = {
  href: string;
};
