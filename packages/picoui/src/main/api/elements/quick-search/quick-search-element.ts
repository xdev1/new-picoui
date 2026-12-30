import type { IconContent } from '../../common/icon.js';

export type { QuickSearchAppearance, QuickSearchElement, QuickSearchItem, QuickSearchLoader, QuickSearchSelectDetail };

/**
 * A quick search: a dialog with a field and the entries that fit the typed text (pages, records,
 * commands), opened by a key (Ctrl+K, on a Mac ⌘K) or by the app. It has no box and no button of
 * its own: the app opens it by `open`, e.g. from a button of its header.
 *
 * @tagname ui-quick-search
 * @csspart dialog - The dialog's surface.
 * @csspart input - The field.
 * @csspart list - The entries.
 * @csspart heading - A section's heading.
 * @csspart option - An entry.
 * @csspart status - The line below the entries: loading, no matches, a failed load, their number.
 * @csspart footer - The line of the keys.
 * @fires {CustomEvent<QuickSearchSelectDetail>} select - The user chose an entry (`detail.id`,
 *   `detail.href`); not for one with an `onSelect`. Not canceled, an entry's `href` is opened by
 *   script.
 * @fires {Event} toggle - It opened or closed, by the user or the app; `open` says which.
 */
declare class QuickSearchElement extends HTMLElement {
  /**
   * The entries it searches itself: all of them while nothing is typed, then those with every typed
   * word in their label, description or group, the best first.
   *
   * @default []
   */
  items: readonly QuickSearchItem[];

  /**
   * Gives more entries for the typed text (`signal`: aborted by the next text), shown after those
   * of `items`; `null`: none.
   *
   * @default null
   */
  load: QuickSearchLoader | null;

  /**
   * The ids of the entries of `items` the user chose last, the newest first: while nothing is typed
   * they are the first section ("Recent"), and not among the others. The app keeps them, e.g. from
   * `select`; an id of no entry is not shown.
   *
   * @default []
   */
  recent: readonly string[];

  /**
   * Whether it is shown; the app sets it to open and to close it.
   *
   * @default false
   * @attr open
   * @reflect
   */
  open: boolean;

  /**
   * The key that opens and closes it, anywhere on the page: the modifiers `Mod` (⌘ on a Mac, else
   * Ctrl), `Ctrl`, `Alt`, `Shift`, `Meta` and one key, joined by `+` (`Mod+Shift+P`, `/`, `F2`);
   * `''`: none. A key without Ctrl, Alt or ⌘ does nothing while the user types in a field.
   *
   * @default 'Mod+K'
   * @attr shortcut
   * @reflect
   */
  shortcut: string;

  /**
   * The field's placeholder; `''`: "Search…" in the provider's language.
   *
   * @default ''
   * @attr placeholder
   * @reflect
   */
  placeholder: string;

  /**
   * The dialog's name for assistive tech; `''`: "Search" in the provider's language.
   *
   * @default ''
   * @attr label
   * @reflect
   */
  label: string;

  /**
   * The element the dialog opens over: at its top edge, centered in its width, e.g. an app's
   * content below its top bar. `null`: in the upper part of the window.
   *
   * @default null
   */
  anchor: Element | null;

  /**
   * The dialog's look: `default` the theme's surface, `dark` a dark one in every color scheme, like
   * a top bar's menus.
   *
   * @default 'default'
   * @attr appearance
   * @reflect
   */
  appearance: QuickSearchAppearance;

  /**
   * The `shortcut` as its keys show it, for a button's text or tooltip: `Ctrl K`, on a Mac `⌘K`;
   * `''` without a shortcut.
   */
  readonly shortcutLabel: string;
}

/**
 * The look of the quick search's dialog: the theme's surface, or a dark one in every color scheme
 * (the theme's `darkBackgroundColor`, like a top bar's menus).
 */
type QuickSearchAppearance = 'default' | 'dark';

/**
 * An entry of the quick search: a page, a record, a command. Its `id` is unique among the entries
 * of its source (the `items`, a `load`'s result). An item of the nav tree fits as it is.
 */
type QuickSearchItem = {
  id: string;
  /** Its text; searched, and ranked by where the typed text is in it. */
  label: string;
  /** A second line, muted; searched too. */
  description?: string | undefined;
  /** Before the label, in the accent; without one, none. */
  icon?: IconContent | undefined;
  /** The heading of its section; searched too. Without one, under no heading. */
  group?: string | undefined;
  /** Where it leads: opened by script when the user chooses it, unless `select` is canceled. */
  href?: string | undefined;
  /** What choosing it does; with one, the element fires no `select` and opens no `href`. */
  onSelect?: (() => void) | undefined;
};

/**
 * Gives more entries for the typed text (records of a server, pages of a search index); it filters
 * and orders them itself. `signal` aborts when a newer text comes or the quick search closes.
 */
type QuickSearchLoader = (
  query: string,
  signal: AbortSignal,
) => readonly QuickSearchItem[] | Promise<readonly QuickSearchItem[]>;

/** The detail of `select`: the entry the user chose, its `href` when it has one. */
type QuickSearchSelectDetail = { id: string; href?: string };
