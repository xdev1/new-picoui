import { describe, expect, it } from 'vitest';

import { getPopupStyleText } from '../../../../main/components/shared/menu/popup-styles.js';
import type { Theme } from '../../../../main/index.js';
import { createTheme } from '../../../../main/themes/index.js';

const css = (theme: Partial<Theme> = {}, number = 1) =>
  getPopupStyleText(createTheme(theme), number).replace(/\s+/g, ' ');

describe('the popup menu\'s stylesheet', () => {
  it('has the values of the package\'s theme, scoped to its number, with no placeholder left', () => {
    const text = css(
      {
        accentColor: 'teal',
        popupBorderRadius: '3px',
        dangerColor: 'crimson',
        hoverBackgroundColor: 'gainsboro',
        mutedTextColor: 'gray',
      },
      4,
    );

    expect(text).toMatch(/^\.menu-popup\[data-theme='4'\] \{/);
    expect(text).toContain('border-radius: 3px');
    expect(text).toContain('outline: 2px solid teal');
    expect(text).toContain('&[data-danger] { color: crimson; }');
    expect(text).toContain(`&[aria-expanded='true'] { background-color: gainsboro; }`);
    expect(text).toContain('& .menu-popup__icon { color: gray; }');
    expect(text).not.toMatch(/var\(--ui-[a-z0-9-]+\)/);
  });

  it('gives a danger item\'s icon and a disabled one\'s their item\'s color', () => {
    expect(css()).toContain(
      `& .menu-popup__item:is([data-danger], [aria-disabled='true']) .menu-popup__icon { color: inherit; }`,
    );
  });

  it('draws the marks of checked items only, in the accent', () => {
    const checked = (role: string) => `[role='${role}'][aria-checked='true'] > .menu-popup__mark::after { content: '';`;
    const text = css({ accentColor: 'teal' });

    expect(text).toContain(checked('menuitemcheckbox'));
    expect(text).toContain(checked('menuitemradio'));
    expect(text).toMatch(
      /menuitemradio'\]\[aria-checked='true'\] > \.menu-popup__mark::after \{[^}]*background-color: teal;/,
    );
    expect(text).not.toContain(`[aria-checked='false']`);
  });

  it('gives a child menu its places in order: beside its item on either side, only then below and above it, at last cut to its room', () => {
    expect(css()).toContain(
      `&[data-child][data-placement='right-start']:not([data-sheet]) { position-area: span-block-end inline-end; position-try-order: normal; position-try-fallbacks: flip-inline, --menu-popup-up, --menu-popup-up flip-inline, --menu-popup-below, --menu-popup-above, --menu-popup-squeeze; }`,
    );
    expect(css()).toContain('@position-try --menu-popup-below { position-area: block-end span-inline-start;');
  });
});
