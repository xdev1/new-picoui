import { describe, expect, it } from 'vitest';

import type { DatePickerTheme } from '../../../../main/components/shared/date-picker/api/theme.js';
import { createDatePickerTheme } from '../../../../main/components/shared/date-picker/themes/default.js';
import { styleSheetOf, styleTextOf } from '../../../../main/components/shared/date-picker/view/styles.js';

const themeKeys = Object.keys(createDatePickerTheme());

// A theme whose every value names its key: the text shows where each key went.
const markedTheme = Object.fromEntries(themeKeys.map((key) => [key, `[${key}]`])) as DatePickerTheme;

describe('the picker\'s styles', () => {
  describe('styleTextOf', () => {
    it('puts a value of the theme into every place of the stylesheet', () => {
      const theme = createDatePickerTheme();
      const text = styleTextOf(theme, '');

      expect(text).not.toContain('--param-');
      expect(text).not.toContain('undefined');
      expect(text).toContain(`font-size: ${theme.fontSize};`);
    });

    it('uses every key of the theme', () => {
      const text = styleTextOf(markedTheme, '');

      expect(themeKeys.filter((key) => !text.includes(`[${key}]`))).toEqual([]);
    });

    it('a key sets what its name says', () => {
      const text = styleTextOf(markedTheme, '');

      expect(text).toMatch(/\.cell--today \{\s+color: \[cellCurrentTextColor\];/);
      expect(text).toMatch(/\.weekend \{\s+background-color: \[cellHighlightedBackgroundColor\];/);
      expect(text).toMatch(
        /\.header--accentuated \{\s+background-color: \[headerAccentuatedBackgroundColor\];\s+color: \[headerAccentuatedTextColor\];/,
      );
      expect(text).toMatch(/outline: 2px solid \[focusRingColor\];/);
    });

    it('the time rows have the cells\' look', () => {
      const text = styleTextOf(markedTheme, '');

      expect(text).toMatch(/\.digits \{[^}]+background-color: \[cellHighlightedBackgroundColor\];/);
      expect(text).toMatch(
        /\.meridiem-option--chosen:hover \{\s+background-color: \[cellSelectedBackgroundColor\];\s+color: \[cellSelectedTextColor\];/,
      );
    });

    it('adds the app\'s styles after the picker\'s', () => {
      const own = styleTextOf(createDatePickerTheme(), '');

      expect(styleTextOf(createDatePickerTheme(), '.cell { color: red; }')).toBe(`${own}\n.cell { color: red; }`);
    });

    it('is the same text for the same values', () => {
      const teal = () => createDatePickerTheme({ focusRingColor: 'teal' });

      expect(styleTextOf(teal(), '')).toBe(styleTextOf(teal(), ''));
      expect(styleTextOf(teal(), '')).not.toBe(styleTextOf(createDatePickerTheme(), ''));
    });

    it('throws for a theme without one of its keys', () => {
      const theme: Partial<DatePickerTheme> = createDatePickerTheme();

      delete theme.focusRingColor;

      expect(() => styleTextOf(theme as DatePickerTheme, '')).toThrow(
        new TypeError('The date picker\'s theme has no focusRingColor'),
      );
    });
  });

  describe('styleSheetOf', () => {
    it('gives one stylesheet per text', () => {
      const sheet = styleSheetOf('.one { color: red; }');

      expect(sheet).toBeInstanceOf(CSSStyleSheet);
      expect(styleSheetOf('.one { color: red; }')).toBe(sheet);
      expect(styleSheetOf('.two { color: red; }')).not.toBe(sheet);
    });
  });
});
