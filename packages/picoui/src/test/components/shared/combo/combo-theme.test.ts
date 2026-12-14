import { describe, expect, it } from 'vitest';

import { createComboTheme } from '../../../../main/components/shared/combo/combo-theme.js';
import { getPopupStyleText } from '../../../../main/components/shared/combo/popup-styles.js';

// The CSS of one theme, without line breaks, so a rule and its values can be matched on one line.
const css = (theme: Parameters<typeof createComboTheme>[0]) =>
  getPopupStyleText(createComboTheme(theme), 1).replace(/\s+/g, ' ');

describe('createComboTheme', () => {
  it('puts the given keys on the default theme, ignoring undefined ones', () => {
    const theme = createComboTheme({ selectionMarkColor: 'teal', fontSize: undefined });

    expect(theme.selectionMarkColor).toBe('teal');
    expect(theme.fontSize).toBe('0.875rem');
    expect(createComboTheme()).not.toBe(createComboTheme());
  });

  it('puts the theme\'s values into the stylesheet, scoped to its number, without custom properties', () => {
    const text = getPopupStyleText(createComboTheme({ selectionMarkColor: 'teal', borderRadius: '3px' }), 7);

    expect(text).toMatch(/^\.combo-popup\[data-theme='7'\] \{/);
    expect(text).toContain('background-color: teal');
    expect(text).toContain('border-radius: 3px');
    expect(text).not.toMatch(/var\(--|[\s{;]--[a-z-]+:/);
  });

  it('turns the selection mark\'s position into order and display', () => {
    const single = '[aria-multiselectable=\'false\'] .combo-popup__selection-mark {';

    expect(css({})).toContain(`${single} order: -1; display: block; }`);
    expect(css({ selectionMarkPosition: 'end' })).toContain(`${single} order: 1; display: block; }`);
    expect(css({ selectionMarkPosition: 'none' })).toContain(`${single} order: 0; display: none; }`);
  });

  it('fills the multiple mode\'s keys from the single mode\'s, unless given', () => {
    const multiple = '[aria-multiselectable=\'true\'] .combo-popup__selection-mark {';

    expect(css({ selectionMarkPosition: 'end' })).toContain(`${multiple} order: 1;`);
    expect(css({ selectionMarkPosition: 'end', selectionMarkMultiplePosition: 'none' })).toContain(
      `${multiple} order: 0; display: none; }`,
    );
    expect(css({ selectionMarkColor: 'teal' })).not.toContain('var(');
    expect(css({ selectionMarkColor: 'teal' }).match(/background-color: teal/g)).toHaveLength(2);
  });

  it('hides a layer without an icon', () => {
    expect(css({})).toContain('display: none; mask-image: none;');
    expect(css({ selectionMarkSecondaryIcon: 'url(box.svg)' })).toContain('display: block; mask-image: url(box.svg);');
  });

  it('gives a picked and highlighted option the highlight, unless it has its own', () => {
    const rule = '&[aria-selected=\'true\'][data-active] { background-color:';

    expect(css({ optionActiveBackgroundColor: 'gray' })).toContain(`${rule} gray; }`);
    expect(css({ optionSelectedActiveBackgroundColor: 'navy' })).toContain(`${rule} navy; }`);
  });
});
