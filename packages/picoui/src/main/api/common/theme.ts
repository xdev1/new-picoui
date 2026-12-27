export type { ErrorPlacement, FieldFocusIndicator, Theme };

/**
 * Where a field's message shows: `inline` below the field, in the form's flow (the fields below
 * move down), or `overlay`, a badge right below the field, over what follows (no field moves).
 */
type ErrorPlacement = 'inline' | 'overlay';

/**
 * How a field shows its focus: a `ring` around its frame, or a `line` at the bottom of it, which
 * grows from the middle (at once for a user who wants reduced motion).
 */
type FieldFocusIndicator = 'ring' | 'line';

/**
 * The look of the forms' fields: one theme for all of them, CSS values. The default
 * (`createTheme()`) reads the design language's `--ui-*` tokens, each with its own value as the
 * fallback; `createFluentTheme()` and `createMantineTheme()` read the custom properties of those
 * libraries.
 */
type Theme = {
  /** The text around the controls: labels, the checkboxes' labels. */
  textColor: string;
  /** Descriptions, placeholders, icons, the options' second lines. */
  mutedTextColor: string;
  /** The page behind a popup (what a pressed accent mixes with). */
  backgroundColor: string;
  /**
   * The ground of the surfaces that are dark in every color scheme: the top bar, the cockpit's
   * navigation, their menus and tooltips. The texts and lines on it are the theme's colors of a
   * dark scheme.
   */
  darkBackgroundColor: string;
  /** Inputs, selects, popups and secondary buttons. */
  fieldBackgroundColor: string;
  /** The text in them. */
  fieldTextColor: string;
  /** The frame of the controls and popups. */
  borderColor: string;
  /**
   * The bottom line of the fields' frame (inputs, selects, the date field); by default the
   * `borderColor`.
   */
  fieldBorderBottomColor: string;
  /** Lighter lines (between the date picker's sheets). */
  dividerColor: string;
  /** A hovered button, option or day. */
  hoverBackgroundColor: string;
  /** A pressed button. */
  activeBackgroundColor: string;
  /** A soft mark (the date picker's highlighted days). */
  highlightBackgroundColor: string;
  /** Primary buttons, checked boxes, chosen days, focus rings. */
  accentColor: string;
  /**
   * How a field with a frame (the text fields, the choice fields, the date field) shows its focus:
   * `ring` (the default) or `line`. Every other control has a ring.
   */
  fieldFocusIndicator: FieldFocusIndicator;
  /**
   * From a control's edge to its focus ring (a ring inside a control, e.g. a row's or a tab's, has
   * none). The default is the ring's width inwards, so nothing of a ring is outside its control,
   * where a scroll area would cut it.
   */
  focusRingOffset: string;
  /** Text and marks on the accent. */
  accentTextColor: string;
  /** Messages, the required mark, invalid frames, danger buttons. */
  dangerColor: string;
  /**
   * Where a field's message shows: `overlay` (the default: a badge right below the field, its text
   * and border in the danger color on the `fieldBackgroundColor`, in the top layer, with an arrow
   * pointing at the field, shown while the focus is in the field) or `inline` (its text in the
   * danger color, in the flow).
   */
  errorPlacement: ErrorPlacement;
  /** Controls: inputs, selects, checkboxes' corners aside. */
  borderRadius: string;
  /** Buttons, and what looks like one: a row under the pointer, a segment. */
  buttonBorderRadius: string;
  /** Popups, dialogs, cards. */
  popupBorderRadius: string;
  /** What floats above the page: menus, lists, popovers. */
  popupBoxShadow: string;
  /**
   * The font of every element's text (a CSS `font-family`). The layout elements and the link have
   * none of their own: they take the text's around them.
   */
  fontFamily: string;
  /** The controls' text. */
  fontSize: string;
  /** Descriptions, messages, small buttons. */
  smallFontSize: string;
  /** Large buttons. */
  largeFontSize: string;
  /** A heading of the first level (`<ui-heading level="1">`), the largest. */
  heading1FontSize: string;
  /** A heading of the second level. */
  heading2FontSize: string;
  /** A heading of the third level. */
  heading3FontSize: string;
  /** A heading of the fourth level. */
  heading4FontSize: string;
  /** A heading of the fifth level. */
  heading5FontSize: string;
  /** A heading of the sixth level. */
  heading6FontSize: string;
  /** The headings' weight, at every level. */
  headingFontWeight: string;
};
