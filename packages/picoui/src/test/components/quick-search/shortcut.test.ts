import { describe, expect, it } from 'vitest';

import {
  matchesShortcut,
  parseShortcut,
  shortcutLabelOf,
  shortcutText,
} from '../../../main/components/quick-search/shortcut.js';

const names = { ctrl: 'Ctrl', alt: 'Alt', shift: 'Shift' };

const key = (init: KeyboardEventInit) => new KeyboardEvent('keydown', init);

describe('shortcut', () => {
  it('parses the modifiers and the key, in any case and with spaces', () => {
    expect(parseShortcut('mod + k')).toEqual({
      mod: true,
      ctrl: false,
      alt: false,
      shift: false,
      meta: false,
      key: 'k',
    });
    expect(parseShortcut('Ctrl+Shift+P')).toMatchObject({ ctrl: true, shift: true, key: 'p' });
    expect(parseShortcut('/')).toMatchObject({ mod: false, key: '/' });
    expect(parseShortcut('Mod++')).toMatchObject({ mod: true, key: '+' });
    expect(parseShortcut('Alt+Space')).toMatchObject({ alt: true, key: ' ' });
  });

  it('gives `null` for none, and `undefined` for a text that is no shortcut', () => {
    expect(parseShortcut('')).toBeNull();
    expect(parseShortcut('Mod')).toBeUndefined();
    expect(parseShortcut('Mod+')).toBeUndefined();
    expect(parseShortcut('Hyper+K')).toBeUndefined();
    expect(parseShortcut('Mod+Mod+K')).toBeUndefined();
    expect(parseShortcut('K+Mod')).toBeUndefined();
  });

  it('writes a shortcut in one spelling', () => {
    expect(shortcutText('shift + mod + k')).toBe('Mod+Shift+K');
    expect(shortcutText('f2')).toBe('F2');
    expect(shortcutText('')).toBe('');
    expect(shortcutText('Hyper+K')).toBe('Hyper+K');
  });

  it('takes `Mod` as Ctrl, on a Mac as ⌘', () => {
    const shortcut = parseShortcut('Mod+K')!;

    expect(matchesShortcut(shortcut, key({ key: 'k', ctrlKey: true }), false)).toBe(true);
    expect(matchesShortcut(shortcut, key({ key: 'k', metaKey: true }), false)).toBe(false);
    expect(matchesShortcut(shortcut, key({ key: 'k', metaKey: true }), true)).toBe(true);
    expect(matchesShortcut(shortcut, key({ key: 'k' }), false)).toBe(false);
    expect(matchesShortcut(shortcut, key({ key: 'k', ctrlKey: true, altKey: true }), false)).toBe(false);
  });

  it('counts Shift for a letter, not for a sign', () => {
    expect(matchesShortcut(parseShortcut('Mod+K')!, key({ key: 'K', ctrlKey: true, shiftKey: true }), false)).toBe(
      false,
    );
    expect(matchesShortcut(parseShortcut('Mod+Shift+P')!, key({ key: 'P', ctrlKey: true, shiftKey: true }), false))
      .toBe(true);
    expect(matchesShortcut(parseShortcut('/')!, key({ key: '/', shiftKey: true }), false)).toBe(true);
  });

  it('shows a shortcut as its keys, on a Mac by their symbols', () => {
    expect(shortcutLabelOf(parseShortcut('Mod+K')!, false, names)).toBe('Ctrl K');
    expect(shortcutLabelOf(parseShortcut('Mod+Shift+P')!, false, names)).toBe('Ctrl Shift P');
    expect(shortcutLabelOf(parseShortcut('Mod+K')!, true, names)).toBe('⌘K');
    expect(shortcutLabelOf(parseShortcut('Mod+Shift+P')!, true, names)).toBe('⇧⌘P');
    expect(shortcutLabelOf(parseShortcut('/')!, false, names)).toBe('/');
    expect(shortcutLabelOf(parseShortcut('Ctrl+K')!, false, { ...names, ctrl: 'Strg' })).toBe('Strg K');
  });
});
