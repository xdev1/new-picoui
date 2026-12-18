import { constant, withoutUndefined } from '../core/utils.js';
import type { DatePickerTheme } from '../index.js';

export { createDatePickerTheme, DEFAULT_THEME };

// The accent of the design language, and its darker and lighter mixes.
const ACCENT = 'light-dark(#1a1a1a, #f0f0f0)';
const ON_ACCENT = 'light-dark(#fff, #111)';
const HOVER = 'light-dark(#f5f5f5, #1d1d1d)';
const MUTED = 'light-dark(#666, #bbb)';

// The default theme, used when the config has none: the values of the design language (`ui.css`, its `ui-*` tokens).
// Internal: an app starts from `createDatePickerTheme({ cellSelectedBackgroundColor: '…' })`.
const DEFAULT_THEME = constant<DatePickerTheme>({
  backgroundColor: 'transparent',
  borderColor: 'light-dark(#dee2e6, #424242)',
  buttonBorderRadius: '5px',
  cellAdjacentDisabledTextColor: 'light-dark(#ced4da, #424242)',
  cellAdjacentTextColor: MUTED,
  cellCurrentTextColor: ACCENT,
  cellDisabledTextColor: 'light-dark(#adb5bd, #5c5f66)',
  cellHighlightedBackgroundColor: 'light-dark(#f7f7f7, #1a1a1a)',
  cellHoverBackgroundColor: HOVER,
  cellHoverTextColor: 'CanvasText',
  cellInRangeBackgroundColor: `color-mix(in srgb, ${ACCENT} 15%, transparent)`,
  cellSelectedBackgroundColor: ACCENT,
  cellSelectedHoverBackgroundColor: `color-mix(in srgb, ${ACCENT} 85%, light-dark(#000, #fff))`,
  cellSelectedTextColor: ON_ACCENT,
  focusRingColor: ACCENT,
  fontFamily: 'inherit',
  fontSize: '0.875rem',
  headerAccentuatedActiveBackgroundColor: `color-mix(in srgb, ${ACCENT} 70%, light-dark(#000, #fff))`,
  headerAccentuatedActiveTextColor: ON_ACCENT,
  headerAccentuatedBackgroundColor: ACCENT,
  headerAccentuatedHoverBackgroundColor: `color-mix(in srgb, ${ACCENT} 85%, light-dark(#000, #fff))`,
  headerAccentuatedHoverTextColor: ON_ACCENT,
  headerAccentuatedTextColor: ON_ACCENT,
  headerActiveBackgroundColor: 'light-dark(#e9ecef, #262626)',
  headerActiveTextColor: 'CanvasText',
  headerBackgroundColor: 'transparent',
  headerHoverBackgroundColor: HOVER,
  headerHoverTextColor: 'CanvasText',
  headerTextColor: MUTED,
  textColor: 'inherit',
});

/**
 * The default theme (the design language's look) with the given keys on top (an `undefined` key hides nothing): a
 * new object each call.
 */
function createDatePickerTheme(theme: Partial<DatePickerTheme> = {}): DatePickerTheme {
  return { ...DEFAULT_THEME, ...withoutUndefined(theme) };
}
