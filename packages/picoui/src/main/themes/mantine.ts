import type { OptionalValues } from '../api/common/optional-values.js';
import type { Theme } from '../api/common/theme.js';
import { themeWith } from './theme-with.js';

export { createMantineTheme };

// A color of Mantine's palettes, which have the same value in both color schemes.
const palette = (shade: string, fallback: string) => `var(--mantine-color-${shade}, ${fallback})`;

// A neutral color of Mantine 9: the custom property of its meaning, and on a dark ground (`color-scheme: dark`) the
// shade it has there: the property has only the page's side, and the top bar is dark on a light page too.
const neutral = (name: string, light: string, darkShade: string, dark: string) =>
  `light-dark(${palette(name, light)}, ${palette(darkShade, dark)})`;

const mantineTheme: Theme = {
  textColor: neutral('text', '#000', 'dark-0', '#c9c9c9'),
  mutedTextColor: neutral('dimmed', '#868e96', 'dark-2', '#828282'),
  backgroundColor: neutral('body', '#fff', 'dark-7', '#242424'),
  darkBackgroundColor: palette('dark-7', '#242424'),
  fieldBackgroundColor: neutral('default', '#fff', 'dark-6', '#2e2e2e'),
  fieldTextColor: neutral('text', '#000', 'dark-0', '#c9c9c9'),
  borderColor: neutral('default-border', '#ced4da', 'dark-4', '#424242'),
  fieldBorderBottomColor: neutral('default-border', '#ced4da', 'dark-4', '#424242'),
  dividerColor: neutral('gray-3', '#dee2e6', 'dark-4', '#424242'),
  hoverBackgroundColor: neutral('default-hover', '#f8f9fa', 'dark-5', '#3b3b3b'),
  activeBackgroundColor: neutral('gray-1', '#f1f3f5', 'dark-4', '#424242'),
  highlightBackgroundColor: neutral('gray-0', '#f8f9fa', 'dark-8', '#1f1f1f'),
  accentColor: 'var(--mantine-primary-color-filled, light-dark(#228be6, #1971c2))',
  fieldFocusIndicator: 'ring',
  focusRingOffset: '2px',
  accentTextColor: 'var(--mantine-primary-color-contrast, #fff)',
  dangerColor: palette('error', 'light-dark(#fa5252, #e03131)'),
  errorPlacement: 'overlay',
  borderRadius: 'var(--mantine-radius-default, 8px)',
  buttonBorderRadius: 'var(--mantine-radius-default, 8px)',
  popupBorderRadius: 'var(--mantine-radius-default, 8px)',
  popupBoxShadow:
    'var(--mantine-shadow-md, 0 1px 3px rgb(0 0 0 / 5%), 0 20px 25px -5px rgb(0 0 0 / 5%), 0 10px 10px -5px rgb(0 0 0 / 4%))',
  fontFamily:
    'var(--mantine-font-family, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif)',
  fontSize: 'var(--mantine-font-size-sm, 0.875rem)',
  smallFontSize: 'var(--mantine-font-size-xs, 0.75rem)',
  largeFontSize: 'var(--mantine-font-size-md, 1rem)',
  heading1FontSize: 'var(--mantine-h1-font-size, 2.125rem)',
  heading2FontSize: 'var(--mantine-h2-font-size, 1.625rem)',
  heading3FontSize: 'var(--mantine-h3-font-size, 1.375rem)',
  heading4FontSize: 'var(--mantine-h4-font-size, 1.125rem)',
  heading5FontSize: 'var(--mantine-h5-font-size, 1rem)',
  heading6FontSize: 'var(--mantine-h6-font-size, 0.875rem)',
  headingFontWeight: 'var(--mantine-heading-font-weight, 700)',
};

/**
 * A theme in the style of Mantine 9, for an app that has it, or likes its look: its custom properties
 * (`--mantine-color-body`, …), each with Mantine's own value as the fallback, so it also works without it. The given
 * keys on top, like `createTheme()`. The font is the page's.
 */
function createMantineTheme(theme: OptionalValues<Theme> = {}): Theme {
  return themeWith(mantineTheme, theme);
}
