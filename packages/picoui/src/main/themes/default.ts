import type { OptionalValues } from '../api/common/optional-values.js';
import type { Theme } from '../api/common/theme.js';
import { themeWith } from './theme-with.js';

export { createTheme, defaultTheme };

// The design language's token with its own value as the fallback: the page's look where the page has the design
// language, the same look without it. A change of a token's value is made in `design-language.css` first, then here.
const ui = (token: string, fallback: string) => `var(--ui-${token}, ${fallback})`;

// The default theme, used when the config has none. Internal: an app starts from `createTheme({ … })`.
const defaultTheme: Theme = {
  textColor: ui('color-text', 'CanvasText'),
  mutedTextColor: ui('color-muted', 'light-dark(#666, #bbb)'),
  backgroundColor: ui('color-background', 'Canvas'),
  darkBackgroundColor: ui('color-background-dark', '#272a2f'),
  fieldBackgroundColor: ui('color-field', 'light-dark(#fff, #111)'),
  fieldTextColor: ui('color-field-text', 'light-dark(#111, #f5f5f5)'),
  borderColor: ui('color-border', 'light-dark(#b2b8be, #696a6c)'),
  fieldBorderBottomColor: ui('color-border', 'light-dark(#b2b8be, #696a6c)'),
  dividerColor: ui('color-divider', 'light-dark(#dee2e6, #424242)'),
  hoverBackgroundColor: ui('color-hover', 'light-dark(#f5f5f5, #1d1d1d)'),
  activeBackgroundColor: ui('color-active', 'light-dark(#ebebeb, #262626)'),
  highlightBackgroundColor: ui('color-subtle', 'light-dark(#f7f7f7, #1a1a1a)'),
  accentColor: ui('color-accent', 'light-dark(#1a1a1a, #f0f0f0)'),
  fieldFocusIndicator: 'ring',
  focusRingOffset: '-2px',
  accentTextColor: ui('color-on-accent', 'light-dark(#fff, #111)'),
  dangerColor: ui('color-danger', 'light-dark(#b3141f, #ff6b63)'),
  errorPlacement: 'overlay',
  borderRadius: ui('radius-sm', '2px'),
  buttonBorderRadius: ui('radius-md', '5px'),
  popupBorderRadius: ui('radius-lg', '6px'),
  popupBoxShadow: ui('shadow-md', '0 4px 12px light-dark(rgb(0 0 0 / 15%), rgb(0 0 0 / 60%))'),
  fontFamily: ui('font-sans', '\'Inter Variable\', Inter, system-ui, sans-serif'),
  fontSize: ui('font-size-sm', '0.875rem'),
  smallFontSize: ui('font-size-xs', '0.75rem'),
  largeFontSize: ui('font-size-md', '1rem'),
  heading1FontSize: ui('font-size-heading-1', '1.75rem'),
  heading2FontSize: ui('font-size-heading-2', '1.375rem'),
  heading3FontSize: ui('font-size-heading-3', '1.125rem'),
  heading4FontSize: ui('font-size-heading-4', '1rem'),
  heading5FontSize: ui('font-size-heading-5', '0.875rem'),
  heading6FontSize: ui('font-size-heading-6', '0.75rem'),
  headingFontWeight: ui('font-weight-heading', '600'),
};

/**
 * The default theme (the design language's look: its `--ui-*` tokens, with their values as fallbacks) with the given
 * keys on top (an `undefined` key hides nothing): a new object each call. A `borderColor` without a
 * `fieldBorderBottomColor` is the whole frame's.
 */
function createTheme(theme: OptionalValues<Theme> = {}): Theme {
  return themeWith(defaultTheme, theme);
}
