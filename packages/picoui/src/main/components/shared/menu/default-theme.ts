import { constant, withoutUndefined } from '../utils.js';
import type { MenuTheme } from './types.js';

export { createMenuTheme, DEFAULT_THEME };

const MUTED = 'light-dark(#666, #bbb)';
const ACCENT = 'light-dark(#1a1a1a, #f0f0f0)';

// An SVG's shape as a CSS image, for a mask: only its shape counts.
const svgUrl = (shape: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>${shape}</svg>`)
  }")`;

const STROKE = `fill='none' stroke='black' stroke-linecap='round' stroke-linejoin='round'`;

// The default theme, used when the config has none: the values of the design language (`ui.css`, its `ui-*` tokens).
// Internal: an app starts from `createMenuTheme({ minWidth: '16em' })`.
const DEFAULT_THEME = constant<MenuTheme>({
  backgroundColor: 'light-dark(#fff, #111)',
  borderColor: 'light-dark(#b2b8be, #696a6c)',
  borderRadius: '2px',
  boxShadow: '0 4px 12px light-dark(rgb(0 0 0 / 15%), rgb(0 0 0 / 60%))',
  checkboxMarkColor: ACCENT,
  checkboxMarkIcon: svgUrl(`<path d='M5 12l5 5l10 -10' ${STROKE} stroke-width='2.5'/>`),
  checkboxMarkSecondaryColor: 'transparent',
  checkboxMarkSecondaryIcon: 'none',
  checkboxMarkUncheckedColor: 'transparent',
  checkboxMarkUncheckedIcon: 'none',
  checkboxMarkUncheckedSecondaryColor: 'transparent',
  checkboxMarkUncheckedSecondaryIcon: 'none',
  detailTextColor: MUTED,
  fontFamily: 'inherit',
  fontSize: '0.875rem',
  itemActiveBackgroundColor: 'light-dark(#f5f5f5, #1d1d1d)',
  itemBorderRadius: '2px',
  itemDangerTextColor: 'light-dark(#c92a2a, #ff8787)',
  itemDisabledTextColor: 'light-dark(#adb5bd, #5c5f66)',
  itemFocusRingColor: ACCENT,
  itemIconColor: 'currentColor',
  itemMenuButtonColor: MUTED,
  itemMenuButtonIcon: svgUrl(`<path d='M5 12h.01M12 12h.01M19 12h.01' ${STROKE} stroke-width='3'/>`),
  // The window's: beside its anchor the placement cuts a menu to its room, at a point only this does.
  maxHeight: 'calc(100dvh - 16px)',
  minWidth: '13.7em',
  radioMarkColor: ACCENT,
  radioMarkIcon: svgUrl(`<circle cx='12' cy='12' r='4.5'/>`),
  radioMarkSecondaryColor: 'transparent',
  radioMarkSecondaryIcon: 'none',
  radioMarkUncheckedColor: 'transparent',
  radioMarkUncheckedIcon: 'none',
  radioMarkUncheckedSecondaryColor: 'transparent',
  radioMarkUncheckedSecondaryIcon: 'none',
  sectionTextColor: MUTED,
  separatorColor: 'light-dark(#dee2e6, #424242)',
  sheetBackdropColor: 'rgb(0 0 0 / 32%)',
  sheetBorderRadius: '12px',
  submenuArrowColor: MUTED,
  submenuArrowIcon: svgUrl(`<path d='M9 6l6 6l-6 6' ${STROKE} stroke-width='2'/>`),
  textColor: 'light-dark(#111, #f5f5f5)',
});

/**
 * The default theme (the design language's look) with the given keys on top (an `undefined` key hides nothing): a
 * new object each call.
 */
function createMenuTheme(theme: Partial<MenuTheme> = {}): MenuTheme {
  return { ...DEFAULT_THEME, ...withoutUndefined(theme) };
}
