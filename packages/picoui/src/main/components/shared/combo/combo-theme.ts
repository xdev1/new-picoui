import { constant, withoutUndefined } from '../utils.js';
import type { ComboTheme } from './types.js';

export { createComboTheme, DEFAULT_THEME };

const MUTED = 'light-dark(#666, #bbb)';

// The selection mark's tick, as a mask: only its shape counts.
const TICK_ICON = `url("data:image/svg+xml,${
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'><path d='M5 12l5 5l10 -10'/></svg>`,
  )
}")`;

// The default theme, used when the popup's config has none: the values of the design language (`ui.css`, its `ui-*`
// tokens). Internal: an app starts from `createComboTheme({ maxHeight: '24rem' })`. The optional keys are left out:
// they follow their single mode's key (`selectionMarkMultipleIcon` follows `selectionMarkIcon`).
const DEFAULT_THEME = constant<ComboTheme>({
  backgroundColor: 'light-dark(#fff, #111)',
  borderColor: 'light-dark(#b2b8be, #696a6c)',
  borderRadius: '2px',
  boxShadow: '0 4px 12px light-dark(rgb(0 0 0 / 15%), rgb(0 0 0 / 60%))',
  fontFamily: 'inherit',
  fontSize: '0.875rem',
  groupTextColor: MUTED,
  maxHeight: '18rem',
  optionActiveBackgroundColor: 'light-dark(#f5f5f5, #1d1d1d)',
  optionBorderRadius: '2px',
  optionDisabledTextColor: 'light-dark(#adb5bd, #5c5f66)',
  optionSelectedBackgroundColor: 'transparent',
  optionSelectedFontWeight: 'inherit',
  optionSelectedTextColor: 'inherit',
  selectionMarkColor: 'light-dark(#1a1a1a, #f0f0f0)',
  selectionMarkIcon: TICK_ICON,
  selectionMarkMultipleUnselectedColor: 'transparent',
  selectionMarkMultipleUnselectedIcon: 'none',
  selectionMarkMultipleUnselectedSecondaryColor: 'transparent',
  selectionMarkMultipleUnselectedSecondaryIcon: 'none',
  selectionMarkPosition: 'start',
  selectionMarkSecondaryColor: 'transparent',
  selectionMarkSecondaryIcon: 'none',
  statusTextColor: MUTED,
  textColor: 'light-dark(#111, #f5f5f5)',
});

/**
 * The default theme (the design language's look) with the given keys on top (an `undefined` key hides nothing): a
 * new object each call.
 */
function createComboTheme(theme: Partial<ComboTheme> = {}): ComboTheme {
  return { ...DEFAULT_THEME, ...withoutUndefined(theme) };
}
