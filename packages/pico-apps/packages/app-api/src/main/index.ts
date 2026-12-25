import type { Theme } from 'picoui';

export type {
  App,
  AppAdministrationElement,
  AppAdministrationHost,
  AppElement,
  AppGroup,
  AppHost,
  AppManifest,
  AppPermission,
  AppSettings,
  AppText,
  AppUser,
};
export { API_VERSION, defineApp };

/**
 * The version of this interface. A change that breaks an app built before it raises it; the shell
 * does not start an app of another version.
 */
const API_VERSION = 1;

/** A text per language (`en`, `de`); English where the user's has none. */
type AppText = {
  readonly en: string;
  readonly [language: string]: string;
};

/**
 * Something in an app that only some users may do. The administrators give it to groups; a user has
 * it as soon as one of their groups has it, an administrator likewise.
 */
type AppPermission = {
  /** What the app asks for (`host.may('publish')`): small letters, digits and hyphens, a letter first. */
  readonly id: string;
  /** What it allows, e.g. "Publish notes". */
  readonly label: AppText;
};

/** What the shell shows of an app before it is loaded. */
type AppManifest = {
  /**
   * The first segment of the app's URLs (`/notes`): small letters, digits and hyphens, a letter
   * first.
   */
  readonly id: string;
  readonly title: AppText;
  /** One line, on the app's card of the start page. */
  readonly description: AppText;
  /** The URL of an SVG, drawn in the color of its place. */
  readonly icon: string;
  /** What the administrators can allow groups in the app. Left out: nothing. */
  readonly permissions?: readonly AppPermission[];
};

/** The signed-in user. */
type AppUser = {
  readonly id: string;
  readonly name: string;
  /** The URL of a picture. */
  readonly picture?: string;
};

/** What an app keeps for the signed-in user on the server, without a server part of its own. */
type AppSettings = {
  /**
   * All that is saved, an empty object at first. Not checked: an older version of the app may have
   * saved it. Rejects when the server does not answer.
   */
  load: () => Promise<Readonly<Partial<Record<string, unknown>>>>;
  /**
   * Saves the given keys, as JSON; the others stay as they are. Saved in the order of the calls, and
   * a `load()` after it has them. At most 20,000 characters in all. Rejects when it is not saved.
   */
  save: (changes: Readonly<Record<string, unknown>>) => Promise<void>;
};

/** What the shell gives an app. Its functions need no `this`. */
type AppHost = {
  /**
   * Where the app's URLs begin (`/notes`, no slash at the end). What follows is the app's own: it
   * reads it at its start, changes it with the browser's history, and follows `popstate`, which also
   * comes when the shell leads to another URL of the app.
   */
  readonly basePath: string;
  readonly user: AppUser;
  /**
   * Whether the user has one of the app's permissions (`permissions` of its manifest), as of the
   * page's start. Only for what the app shows: its part of the server has to check it again.
   */
  may: (permission: string) => boolean;
  /** The user's language, e.g. `'de-DE'`. */
  readonly locale: string;
  /**
   * The look, for the app's own `AppRoot` or `AppRootElement`. The color scheme is the page's: the
   * theme's colors follow it.
   */
  readonly theme: Theme;
  /**
   * Reports a change of the user, the language or the theme; returns the function that ends the
   * subscription.
   */
  onChange: (listener: () => void) => () => void;
  /** The app's settings for this user, the same for its element and its `settings` element. */
  readonly settings: AppSettings;
  /**
   * A request to the app's own part of the server (`defineAppServer()` of `app-api/server`), as the
   * signed-in user: `fetch('/n1')` of the app `notes` asks for `/api/notes/n1`; `''` is that part
   * itself. When the session has ended, the shell asks the user to sign in and sends the request
   * again: so its body is a text or a blob, never a stream.
   */
  fetch: (path: string, init?: RequestInit) => Promise<Response>;
  /** Leads to any URL of the shell, e.g. another app's (`/notes/new`). */
  open: (href: string) => void;
  /**
   * Keeps the user from losing what they typed: `hasChanges` is asked when they are about to leave
   * the app (another app, Back, signing out, closing the tab), and while one of the app's guards says
   * `true`, the user is asked first whether to discard it. Not on a way within the app: that is its
   * router's. Returns the function that ends the guard; it also ends with the app's element.
   */
  guardLeave: (hasChanges: () => boolean) => () => void;
};

/**
 * An app's element: it renders while it is connected, as high as its container, and ends its work
 * when it is disconnected.
 */
interface AppElement extends HTMLElement {
  /** Set by the shell before the element is connected. */
  host: AppHost;
}

/** A group of users, as the administrators set it up. */
type AppGroup = {
  readonly id: string;
  readonly name: string;
};

/**
 * What the shell gives an app's `administration` element. Its `fetch` leads to the administrators'
 * part of the app's server (`administer`), which answers nobody else.
 */
type AppAdministrationHost = AppHost & {
  /** All groups, by their names. Rejects when the server does not answer. */
  loadGroups: () => Promise<readonly AppGroup[]>;
};

interface AppAdministrationElement extends HTMLElement {
  /** Set by the shell before the element is connected. */
  host: AppAdministrationHost;
}

/** An app as its module exports it, under the name `app`. */
type App = {
  readonly apiVersion: number;
  /** Not registered: the shell does it. */
  readonly element: new() => AppElement;
  /**
   * The app's settings, a second element, which the app "Settings" shows on the app's page. As high
   * as its content, without a title or padding of its own; its host is the app's. Left out: none.
   */
  readonly settings?: new() => AppElement;
  /**
   * What the administrators set up for all users of the app, an element like `settings`, which the
   * app "Administration" shows on the app's page. Left out: nothing.
   */
  readonly administration?: new() => AppAdministrationElement;
};

/** An app, with the version of the interface it was built on. */
function defineApp(app: Omit<App, 'apiVersion'>): App {
  return { ...app, apiVersion: API_VERSION };
}
