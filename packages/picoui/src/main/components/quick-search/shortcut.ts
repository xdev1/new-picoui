import { constant } from '../shared/utils.js';

export type { Shortcut, ShortcutKeyNames };
export { isMac, matchesShortcut, parseShortcut, shortcutLabelOf, shortcutText };

// A key that opens something, as a text: its modifiers and one key, joined by `+` (`Mod+K`, `Ctrl+Shift+P`, `/`).
// No DOM beyond the keyboard event.

/** A parsed shortcut: its modifiers, and its key as `KeyboardEvent.key` has it, in lower case. */
type Shortcut = {
  /** ⌘ on a Mac, Ctrl elsewhere. */
  mod: boolean;
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
  meta: boolean;
  key: string;
};

/** The modifiers' names as a keyboard of the user's language has them. */
type ShortcutKeyNames = { ctrl: string; alt: string; shift: string };

type Modifier = Exclude<keyof Shortcut, 'key'>;

// The modifiers in the order a shortcut is written in.
const modifiers = constant(['mod', 'ctrl', 'alt', 'shift', 'meta'] as const satisfies readonly Modifier[]);

// A key's name in a shortcut where it is not the event's.
const keyNames = constant<Readonly<Record<string, string>>>({ space: ' ', esc: 'escape', plus: '+' });

// The modifiers' symbols on a Mac, in Apple's order.
const macSymbols = constant([['ctrl', '⌃'], ['alt', '⌥'], ['shift', '⇧'], ['meta', '⌘']] as const);

/** The shortcut a text names; `null` for `''` (none), `undefined` for a text that is none. */
function parseShortcut(text: string): Shortcut | null | undefined {
  const trimmed = text.trim();

  if (trimmed === '') {
    return null;
  }

  // The key `+` itself: `Mod++`.
  const parts = (trimmed.endsWith('++') || trimmed === '+' ? `${trimmed.slice(0, -1)}plus` : trimmed)
    .split('+')
    .map((part) => part.trim().toLowerCase());

  const name = parts.pop() ?? '';
  const key = keyNames[name] ?? name;
  const shortcut: Shortcut = { mod: false, ctrl: false, alt: false, shift: false, meta: false, key };

  if (key === '' || (modifiers as readonly string[]).includes(key)) {
    return undefined;
  }

  for (const part of parts) {
    const modifier = modifiers.find((each) => each === part);

    // Not a modifier, or one twice.
    if (modifier === undefined || shortcut[modifier]) {
      return undefined;
    }

    shortcut[modifier] = true;
  }

  return shortcut;
}

/** A shortcut's text in one spelling (`mod + k`: `Mod+K`); a text that is none as it is. */
function shortcutText(text: string): string {
  const shortcut = parseShortcut(text);

  if (shortcut === undefined) {
    return text;
  }

  return shortcut === null ? '' : [
    ...modifiers.filter((modifier) => shortcut[modifier]).map(capitalized),
    writtenKey(shortcut.key),
  ].join('+');
}

/** Whether a pressed key is the shortcut. */
function matchesShortcut(shortcut: Shortcut, event: KeyboardEvent, mac: boolean): boolean {
  const ctrl = shortcut.ctrl || (shortcut.mod && !mac);
  const meta = shortcut.meta || (shortcut.mod && mac);

  // A sign may need Shift on a keyboard (`/` on a German one): Shift counts only for letters and named keys.
  const shiftCounts = shortcut.key.length > 1 || /\p{L}/u.test(shortcut.key);

  return event.key.toLowerCase() === shortcut.key
    && event.ctrlKey === ctrl
    && event.metaKey === meta
    && event.altKey === shortcut.alt
    && (!shiftCounts || event.shiftKey === shortcut.shift);
}

/** A shortcut as its keys show it: `Ctrl K`, `Ctrl Shift P`; on a Mac `⌘K`, `⇧⌘P`. */
function shortcutLabelOf(shortcut: Shortcut, mac: boolean, names: ShortcutKeyNames): string {
  const key = writtenKey(shortcut.key);

  if (mac) {
    const pressed = { ...shortcut, meta: shortcut.meta || shortcut.mod };

    return `${macSymbols.filter(([modifier]) => pressed[modifier]).map(([, symbol]) => symbol).join('')}${key}`;
  }

  return [
    shortcut.ctrl || shortcut.mod ? names.ctrl : undefined,
    shortcut.alt ? names.alt : undefined,
    shortcut.shift ? names.shift : undefined,
    shortcut.meta ? 'Meta' : undefined,
    key,
  ].filter((part) => part !== undefined).join(' ');
}

/** Whether the keyboard is Apple's: `Mod` is ⌘ there. */
function isMac(): boolean {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
}

// A key as it is written: a single sign in upper case, a name with a capital (`Enter`, `F2`).
function writtenKey(key: string): string {
  return key === ' ' ? 'Space' : key.length === 1 ? key.toUpperCase() : capitalized(key);
}

function capitalized(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}
