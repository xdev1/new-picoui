import type { UiTheme } from '../../api/theme.js';

export type { ToastTheme };
export { DEFAULT_TOAST_THEME, toastThemeOf };

// The values the toasts' stylesheets take (internal): made from the package's theme, one per theme.
type ToastTheme = {
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
  borderRadius: string;
  boxShadow: string;
  // The type's color: the stripe, the icon, the action and the progress ring; the card of a solid toast.
  infoAccentColor: string;
  successAccentColor: string;
  warnAccentColor: string;
  errorAccentColor: string;
  loadingAccentColor: string;
  titleColor: string;
  messageColor: string;
  closeButtonColor: string;
  closeButtonHoverColor: string;
  closeButtonHoverBackgroundColor: string;
  focusRingOffset: string;
  // The text on a solid toast, for every type.
  solidTextColor: string;
  // The card of a dark toast.
  darkBackgroundColor: string;
  darkTextColor: string;
  darkCloseButtonColor: string;
};

// What the package's theme has no key for: the status colors (the design language's), the toasts' own shadow, the
// dark and the solid card.
// The shadow is tighter than the gap between the cards on purpose: one that reaches further lands on the card below,
// and a list of toasts reads as one shaded column.
const BOX_SHADOW = '0 4px 10px rgba(0, 0, 0, 0.10), 0 1px 2px rgba(0, 0, 0, 0.06)';
const INFO_COLOR = 'light-dark(#1971c2, #4dabf7)';
const SUCCESS_COLOR = 'light-dark(#2f9e44, #51cf66)';
const WARN_COLOR = 'light-dark(#e8590c, #ffa94d)';

const toastThemes = new WeakMap<UiTheme, ToastTheme>();

// The toasts in the package's theme: a card in the fields' colors with the popups' radius, the error in the danger
// color.
function toastThemeOf(theme: UiTheme): ToastTheme {
  let toastTheme = toastThemes.get(theme);

  if (toastTheme === undefined) {
    toastTheme = {
      backgroundColor: theme.fieldBackgroundColor,
      textColor: theme.fieldTextColor,
      fontFamily: theme.fontFamily,
      borderRadius: theme.popupBorderRadius,
      boxShadow: BOX_SHADOW,
      infoAccentColor: INFO_COLOR,
      successAccentColor: SUCCESS_COLOR,
      warnAccentColor: WARN_COLOR,
      errorAccentColor: theme.dangerColor,
      // The info's blue: a gray spinner reads as disabled, and a promise's toast changes its color when it settles.
      loadingAccentColor: INFO_COLOR,
      titleColor: theme.fieldTextColor,
      messageColor: theme.mutedTextColor,
      closeButtonColor: theme.mutedTextColor,
      closeButtonHoverColor: theme.fieldTextColor,
      closeButtonHoverBackgroundColor: theme.hoverBackgroundColor,
      focusRingOffset: theme.focusRingOffset,
      solidTextColor: '#ffffff',
      darkBackgroundColor: '#1f2937',
      darkTextColor: '#f9fafb',
      darkCloseButtonColor: '#9ca3af',
    };
    toastThemes.set(theme, toastTheme);
  }

  return toastTheme;
}

// A toast outside a stack (never the case in use).
const DEFAULT_TOAST_THEME: ToastTheme = toastThemeOf({
  textColor: 'CanvasText',
  mutedTextColor: 'GrayText',
  backgroundColor: 'Canvas',
  darkBackgroundColor: '#272a2f',
  fieldBackgroundColor: 'Canvas',
  fieldTextColor: 'CanvasText',
  borderColor: 'GrayText',
  fieldBorderBottomColor: 'GrayText',
  dividerColor: 'GrayText',
  hoverBackgroundColor: 'Canvas',
  activeBackgroundColor: 'Canvas',
  highlightBackgroundColor: 'Canvas',
  accentColor: 'CanvasText',
  fieldFocusIndicator: 'ring',
  focusRingOffset: '-1px',
  accentTextColor: 'Canvas',
  dangerColor: 'light-dark(#c50f1f, #dc626d)',
  errorPlacement: 'inline',
  borderRadius: '2px',
  buttonBorderRadius: '5px',
  popupBorderRadius: '6px',
  popupBoxShadow: 'none',
  fontFamily: 'system-ui, sans-serif',
  fontSize: '1rem',
  smallFontSize: '0.875rem',
  largeFontSize: '1.125rem',
  heading1FontSize: '1.75rem',
  heading2FontSize: '1.375rem',
  heading3FontSize: '1.125rem',
  heading4FontSize: '1rem',
  heading5FontSize: '0.875rem',
  heading6FontSize: '0.75rem',
  headingFontWeight: '600',
});
