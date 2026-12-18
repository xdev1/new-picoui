export type { DatePickerTheme };

/**
 * The look of the picker: CSS values, put into its stylesheet. A key says what it sets: the part (`header…`,
 * `cell…`; none for the whole picker), its state, and the CSS property. A ready one: `createDatePickerTheme()`.
 *
 * The time rows have no keys of their own: a time's box is filled like a cell (`cellHighlighted…`, `cellHover…`,
 * `cellInRange…` while it has the focus), the chosen half of the day like a selected cell.
 */
type DatePickerTheme = {
  /** Behind the whole picker. */
  backgroundColor: string;
  /** The text that has no color of its own: the cells, the weekdays, the week numbers, the times. */
  textColor: string;
  fontFamily: string;
  /** The size of the picker's text. Everything else is relative to it (`em`), so it scales the whole picker. */
  fontSize: string;
  /** The lines between two sheets and above the time rows, and the frame of AM and PM. */
  borderColor: string;
  /** The corners of everything that is filled: a cell, a button of the header, a time's box, AM and PM. */
  buttonBorderRadius: string;
  /** The ring around what has the keyboard's focus, and the caret of a time's box. */
  focusRingColor: string;

  /** The header: its title and its two arrows. */
  headerTextColor: string;
  headerBackgroundColor: string;
  /** A button of the header under the pointer. */
  headerHoverTextColor: string;
  headerHoverBackgroundColor: string;
  /** A button of the header while it is pressed. */
  headerActiveTextColor: string;
  headerActiveBackgroundColor: string;

  /** The header as a bar (`accentuateHeader`). Its text color is also its buttons' focus ring. */
  headerAccentuatedTextColor: string;
  headerAccentuatedBackgroundColor: string;
  headerAccentuatedHoverTextColor: string;
  headerAccentuatedHoverBackgroundColor: string;
  headerAccentuatedActiveTextColor: string;
  /** Also the line between two sheets, across the bar. */
  headerAccentuatedActiveBackgroundColor: string;

  /** A cell under the pointer. Its text color is also the one inside a range. */
  cellHoverTextColor: string;
  cellHoverBackgroundColor: string;
  /** A chosen cell. */
  cellSelectedTextColor: string;
  cellSelectedBackgroundColor: string;
  cellSelectedHoverBackgroundColor: string;
  /** The cells between a range's two ends, also of the range the pointer proposes. */
  cellInRangeBackgroundColor: string;
  /** Today's cell (`highlightCurrent`). */
  cellCurrentTextColor: string;
  /** The weekend's columns (`highlightWeekends`). */
  cellHighlightedBackgroundColor: string;
  /** A cell that cannot be chosen. */
  cellDisabledTextColor: string;
  /** A cell of the period before or after the sheet's own (a day of the next month). */
  cellAdjacentTextColor: string;
  cellAdjacentDisabledTextColor: string;
};
