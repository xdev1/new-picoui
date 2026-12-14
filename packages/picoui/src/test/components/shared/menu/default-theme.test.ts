import { describe, expect, it } from 'vitest';

import { createMenuTheme } from '../../../../main/components/shared/menu/default-theme.js';
import { getPopupStyleText } from '../../../../main/components/shared/menu/popup-styles.js';

const css = (theme: Parameters<typeof createMenuTheme>[0]) =>
  getPopupStyleText(createMenuTheme(theme), 1).replace(/\s+/g, ' ');

describe('createMenuTheme', () => {
  it('puts the given keys on the default theme, ignoring undefined ones', () => {
    const theme = createMenuTheme({ itemIconColor: 'teal', fontSize: undefined });

    expect(theme.itemIconColor).toBe('teal');
    expect(theme.fontSize).toBe('0.875rem');
    expect(createMenuTheme()).not.toBe(createMenuTheme());
  });

  it('puts the theme\'s values into the stylesheet, scoped to its number, without custom properties', () => {
    const text = getPopupStyleText(createMenuTheme({ itemIconColor: 'teal', borderRadius: '3px' }), 4);

    expect(text).toMatch(/^\.menu-popup\[data-theme='4'\] \{/);
    expect(text).toContain('background-color: teal');
    expect(text).toContain('border-radius: 3px');
    expect(text).not.toMatch(/var\(--|[\s{;]--[a-z-]+:/);
  });

  it('draws a mark\'s layer only with an icon', () => {
    const checked = `[role='menuitemcheckbox'][aria-checked='true'] > .menu-popup__mark`;
    const unchecked = `[role='menuitemcheckbox'][aria-checked='false'] > .menu-popup__mark`;

    expect(css({})).toContain(`${checked}::after`);
    expect(css({})).not.toContain(`${checked}::before`);
    expect(css({})).not.toContain(unchecked);
    expect(css({ checkboxMarkUncheckedIcon: 'url(box.svg)' })).toContain(
      `${unchecked}::after { content: ''; mask-image: url(box.svg);`,
    );
  });

  it('gives a child menu its places in order: beside its item on either side, only then below and above it, at last cut to its room', () => {
    expect(css({})).toContain(
      `&[data-child][data-placement='right-start'] { position-area: span-block-end inline-end; position-try-order: normal; position-try-fallbacks: flip-inline, --menu-popup-up, --menu-popup-up flip-inline, --menu-popup-below, --menu-popup-above, --menu-popup-squeeze; }`,
    );
    expect(css({})).toContain('@position-try --menu-popup-below { position-area: block-end span-inline-start;');
  });
});
