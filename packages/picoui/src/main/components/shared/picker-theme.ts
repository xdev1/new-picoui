import type { Theme } from '../../api/common/theme.js';
import type { DatePickerTheme } from './date-picker/index.js';
import { createDatePickerTheme } from './date-picker/index.js';

export { pickerThemeOf };

// The date picker in the forms' theme, one per theme.
const pickerThemes = new WeakMap<Theme, DatePickerTheme>();

function pickerThemeOf(theme: Theme): DatePickerTheme {
  let pickerTheme = pickerThemes.get(theme);

  if (pickerTheme === undefined) {
    pickerTheme = createDatePickerTheme({
      borderColor: theme.dividerColor,
      // The cells are small buttons: never rounder than the default (a theme's pill buttons would make round cells).
      buttonBorderRadius: `min(${theme.buttonBorderRadius}, 5px)`,
      cellAdjacentTextColor: theme.mutedTextColor,
      cellCurrentTextColor: theme.accentColor,
      cellHighlightedBackgroundColor: theme.highlightBackgroundColor,
      cellHoverBackgroundColor: theme.hoverBackgroundColor,
      cellHoverTextColor: theme.fieldTextColor,
      cellInRangeBackgroundColor: `color-mix(in srgb, ${theme.accentColor} 15%, transparent)`,
      cellSelectedBackgroundColor: theme.accentColor,
      cellSelectedHoverBackgroundColor: `color-mix(in srgb, ${theme.accentColor} 85%, ${theme.backgroundColor})`,
      cellSelectedTextColor: theme.accentTextColor,
      focusRingColor: theme.accentColor,
      fontFamily: theme.fontFamily,
      fontSize: theme.fontSize,
      headerAccentuatedActiveBackgroundColor: `color-mix(in srgb, ${theme.accentColor} 70%, light-dark(#000, #fff))`,
      headerAccentuatedActiveTextColor: theme.accentTextColor,
      headerAccentuatedBackgroundColor: theme.accentColor,
      headerAccentuatedHoverBackgroundColor: `color-mix(in srgb, ${theme.accentColor} 85%, light-dark(#000, #fff))`,
      headerAccentuatedHoverTextColor: theme.accentTextColor,
      headerAccentuatedTextColor: theme.accentTextColor,
      headerActiveBackgroundColor: theme.activeBackgroundColor,
      headerActiveTextColor: theme.fieldTextColor,
      headerHoverBackgroundColor: theme.hoverBackgroundColor,
      headerHoverTextColor: theme.fieldTextColor,
      headerTextColor: theme.mutedTextColor,
    });
    pickerThemes.set(theme, pickerTheme);
  }

  return pickerTheme;
}
