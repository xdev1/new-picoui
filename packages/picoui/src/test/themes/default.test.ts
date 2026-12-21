import { describe, expect, it } from 'vitest';

import { createTheme } from '../../main/themes/index.js';

describe('createTheme', () => {
  it('reads the design language tokens with their values as fallbacks', () => {
    const theme = createTheme();

    expect(theme.borderRadius).toBe('var(--ui-radius-sm, 2px)');
    expect(theme.accentColor).toBe('var(--ui-color-accent, light-dark(#1a1a1a, #f0f0f0))');
    expect(theme.focusRingOffset).toBe('-1px');
  });

  it('draws the whole frame of a field in the border color, unless its bottom line has its own', () => {
    expect(createTheme().fieldBorderBottomColor).toBe(createTheme().borderColor);
    expect(createTheme({ borderColor: 'teal' }).fieldBorderBottomColor).toBe('teal');
    expect(createTheme({ borderColor: 'teal', fieldBorderBottomColor: 'navy' }).fieldBorderBottomColor).toBe('navy');
  });

  it('puts the given keys on top, skipping undefined ones, in a new object each call', () => {
    const theme = createTheme({ accentColor: 'rebeccapurple', borderRadius: undefined });

    expect(theme.accentColor).toBe('rebeccapurple');
    expect(theme.borderRadius).toBe('var(--ui-radius-sm, 2px)');
    expect(createTheme()).not.toBe(createTheme());
  });
});
