import { describe, expect, it } from 'vitest';

import { createDatePickerTheme } from '../../../../main/components/shared/date-picker/index.js';

describe('createDatePickerTheme', () => {
  it('gives the default theme: a CSS value for every key', () => {
    const theme = createDatePickerTheme();

    expect(Object.keys(theme)).toHaveLength(30);
    expect(Object.values(theme).filter((value) => typeof value !== 'string' || value === '')).toEqual([]);
    expect(theme.textColor).toBe('inherit');
    expect(theme.buttonBorderRadius).toBe('5px');
  });

  it('puts the given keys on top', () => {
    const theme = createDatePickerTheme({ cellSelectedBackgroundColor: 'royalblue', buttonBorderRadius: '0' });

    expect(theme.cellSelectedBackgroundColor).toBe('royalblue');
    expect(theme.buttonBorderRadius).toBe('0');
    expect(theme.cellSelectedTextColor).toBe(createDatePickerTheme().cellSelectedTextColor);
  });

  it('an undefined key hides nothing', () => {
    const options: { focusRingColor?: string } = {};
    const theme = createDatePickerTheme({ focusRingColor: options.focusRingColor, borderColor: 'gray' });

    expect(theme.focusRingColor).toBe(createDatePickerTheme().focusRingColor);
    expect(theme.borderColor).toBe('gray');
  });

  it('gives a new object each call, which the app may change', () => {
    const theme = createDatePickerTheme();

    theme.textColor = 'navy';

    expect(createDatePickerTheme()).not.toBe(theme);
    expect(createDatePickerTheme().textColor).toBe('inherit');
  });
});
