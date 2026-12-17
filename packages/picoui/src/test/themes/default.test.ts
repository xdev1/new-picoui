import { describe, expect, it } from 'vitest';

import { createUiTheme } from '../../main/themes/index.js';

describe('createUiTheme', () => {
  it('reads the design language tokens with their values as fallbacks', () => {
    const theme = createUiTheme();

    expect(theme.borderRadius).toBe('var(--ui-radius-sm, 2px)');
    expect(theme.accentColor).toBe('var(--ui-color-accent, light-dark(#1a1a1a, #f0f0f0))');
    expect(theme.focusRingOffset).toBe('-1px');
  });

  it('draws the whole frame of a field in the border color, unless its bottom line has its own', () => {
    expect(createUiTheme().fieldBorderBottomColor).toBe(createUiTheme().borderColor);
    expect(createUiTheme({ borderColor: 'teal' }).fieldBorderBottomColor).toBe('teal');
    expect(createUiTheme({ borderColor: 'teal', fieldBorderBottomColor: 'navy' }).fieldBorderBottomColor).toBe('navy');
  });

  it('puts the given keys on top, skipping undefined ones, in a new object each call', () => {
    const theme = createUiTheme({ accentColor: 'rebeccapurple', borderRadius: undefined });

    expect(theme.accentColor).toBe('rebeccapurple');
    expect(theme.borderRadius).toBe('var(--ui-radius-sm, 2px)');
    expect(createUiTheme()).not.toBe(createUiTheme());
  });
});
