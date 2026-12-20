import type { IconContent } from './icon.js';

export type { QuickSearchAppearance, QuickSearchItem, QuickSearchLoader, QuickSearchSelectDetail };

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
  description?: string;
  /** Before the label, in the accent; without one, none. */
  icon?: IconContent;
  /** The heading of its section; searched too. Without one, under no heading. */
  group?: string;
  /** Where it leads: opened by script when the user chooses it, unless `select` is canceled. */
  href?: string;
  /** What choosing it does; with one, the element fires no `select` and opens no `href`. */
  onSelect?: () => void;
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
