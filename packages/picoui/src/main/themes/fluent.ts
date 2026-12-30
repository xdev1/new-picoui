import type { OptionalValues } from '../api/common/optional-values.js';
import type { Theme } from '../api/common/theme.js';
import { themeWith } from './theme-with.js';

export { createFluentTheme };

// A neutral color of Fluent UI 9: its custom property, with its value of `webLightTheme` as the fallback. On a dark
// ground (`color-scheme: dark`) the value of `webDarkTheme`: the property has only the page's side, and the top bar is
// dark on a light page too. A page that is dark without saying so by `color-scheme` gets the property.
const neutral = (name: string, light: string, dark: string) => `light-dark(var(--${name}, ${light}), ${dark})`;

const fluentTheme: Theme = {
  textColor: neutral('colorNeutralForeground1', '#242424', '#fff'),
  mutedTextColor: neutral('colorNeutralForeground3', '#616161', '#adadad'),
  backgroundColor: neutral('colorNeutralBackground1', '#fff', '#292929'),
  // Fluent UI's ground that is dark in both of its themes.
  darkBackgroundColor: 'var(--colorNeutralBackgroundStatic, #333)',
  fieldBackgroundColor: neutral('colorNeutralBackground1', '#fff', '#292929'),
  fieldTextColor: neutral('colorNeutralForeground1', '#242424', '#fff'),
  borderColor: neutral('colorNeutralStroke1', '#d1d1d1', '#666'),
  fieldBorderBottomColor: neutral('colorNeutralStrokeAccessible', '#616161', '#adadad'),
  dividerColor: neutral('colorNeutralStroke2', '#e0e0e0', '#525252'),
  hoverBackgroundColor: neutral('colorNeutralBackground1Hover', '#f5f5f5', '#3d3d3d'),
  activeBackgroundColor: neutral('colorNeutralBackground1Pressed', '#e0e0e0', '#1f1f1f'),
  highlightBackgroundColor: neutral('colorNeutralBackground2', '#fafafa', '#1f1f1f'),
  accentColor: 'var(--colorCompoundBrandBackground, light-dark(#0f6cbd, #479ef5))',
  fieldFocusIndicator: 'line',
  focusRingOffset: '-2px',
  accentTextColor: 'var(--colorNeutralForegroundInverted, light-dark(#fff, #242424))',
  dangerColor: 'var(--colorStatusDangerBorder2, light-dark(#c50f1f, #dc626d))',
  errorPlacement: 'overlay',
  borderRadius: 'var(--borderRadiusMedium, 4px)',
  buttonBorderRadius: 'var(--borderRadiusMedium, 4px)',
  popupBorderRadius: 'var(--borderRadiusMedium, 4px)',
  popupBoxShadow:
    'var(--shadow16, 0 0 2px light-dark(rgb(0 0 0 / 12%), rgb(0 0 0 / 24%)), 0 8px 16px light-dark(rgb(0 0 0 / 14%), rgb(0 0 0 / 28%)))',
  fontFamily:
    'var(--fontFamilyBase, \'Segoe UI\', \'Segoe UI Web (West European)\', -apple-system, BlinkMacSystemFont, Roboto, \'Helvetica Neue\', sans-serif)',
  fontSize: 'var(--fontSizeBase300, 0.875rem)',
  smallFontSize: 'var(--fontSizeBase200, 0.75rem)',
  largeFontSize: 'var(--fontSizeBase400, 1rem)',
  heading1FontSize: 'var(--fontSizeHero800, 2rem)',
  heading2FontSize: 'var(--fontSizeHero700, 1.75rem)',
  heading3FontSize: 'var(--fontSizeBase600, 1.5rem)',
  heading4FontSize: 'var(--fontSizeBase500, 1.25rem)',
  heading5FontSize: 'var(--fontSizeBase400, 1rem)',
  heading6FontSize: 'var(--fontSizeBase300, 0.875rem)',
  headingFontWeight: 'var(--fontWeightSemibold, 600)',
};

/**
 * A theme in the style of Microsoft's Fluent UI 9, for an app that has it, or likes its look: its custom properties
 * (`--colorNeutralForeground1`, …), each with Fluent UI's own value as the fallback, so it also works without it. The
 * given keys on top, like `createTheme()`. Fluent UI sets its properties on its `FluentProvider`, not on the page:
 * the app root belongs inside it. The font is the page's.
 */
function createFluentTheme(theme: OptionalValues<Theme> = {}): Theme {
  return themeWith(fluentTheme, theme);
}
