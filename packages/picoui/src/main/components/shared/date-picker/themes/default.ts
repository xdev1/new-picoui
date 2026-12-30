import type { OptionalValues } from '../api/optional-values.js';
import type { DatePickerTheme } from '../api/theme.js';
import { withoutUndefined } from '../utils.js';

export { createDatePickerTheme };

// The colors several keys share. Each is for a light and for a dark page (`light-dark()`).
const accentColor = 'light-dark(#1a1a1a, #f0f0f0)';
const accentHoverColor = `color-mix(in srgb, ${accentColor} 85%, light-dark(#000, #fff))`;
const accentActiveColor = `color-mix(in srgb, ${accentColor} 70%, light-dark(#000, #fff))`;
const onAccentColor = 'light-dark(#fff, #111)';
const hoverBackgroundColor = 'light-dark(#f5f5f5, #1d1d1d)';
const mutedTextColor = 'light-dark(#666, #bbb)';

// The picker's own look: the page's text and font, a nearly black accent.
const defaultTheme: DatePickerTheme = {
  backgroundColor: 'transparent',
  textColor: 'inherit',
  fontFamily: 'inherit',
  fontSize: '0.875rem',
  borderColor: 'light-dark(#dee2e6, #424242)',
  buttonBorderRadius: '5px',
  focusRingColor: accentColor,

  headerTextColor: mutedTextColor,
  headerBackgroundColor: 'transparent',
  headerHoverTextColor: 'CanvasText',
  headerHoverBackgroundColor: hoverBackgroundColor,
  headerActiveTextColor: 'CanvasText',
  headerActiveBackgroundColor: 'light-dark(#ebebeb, #262626)',

  headerAccentuatedTextColor: onAccentColor,
  headerAccentuatedBackgroundColor: accentColor,
  headerAccentuatedHoverTextColor: onAccentColor,
  headerAccentuatedHoverBackgroundColor: accentHoverColor,
  headerAccentuatedActiveTextColor: onAccentColor,
  headerAccentuatedActiveBackgroundColor: accentActiveColor,

  cellHoverTextColor: 'CanvasText',
  cellHoverBackgroundColor: hoverBackgroundColor,
  cellSelectedTextColor: onAccentColor,
  cellSelectedBackgroundColor: accentColor,
  cellSelectedHoverBackgroundColor: accentHoverColor,
  cellInRangeBackgroundColor: `color-mix(in srgb, ${accentColor} 15%, transparent)`,
  cellCurrentTextColor: accentColor,
  cellHighlightedBackgroundColor: 'light-dark(#f7f7f7, #1a1a1a)',
  cellDisabledTextColor: 'light-dark(#adb5bd, #5c5f66)',
  cellAdjacentTextColor: mutedTextColor,
  cellAdjacentDisabledTextColor: 'light-dark(#ced4da, #424242)',
};

/**
 * The picker's default theme with the given keys on top (an `undefined` key hides nothing): a new object each call.
 *
 * ```ts
 * createDatePickerTheme({ cellSelectedBackgroundColor: 'royalblue', buttonBorderRadius: '0' });
 * ```
 */
function createDatePickerTheme(theme: OptionalValues<DatePickerTheme> = {}): DatePickerTheme {
  return { ...defaultTheme, ...withoutUndefined(theme) };
}
