export type { DatePickerTheme };

/**
 * The look of the picker: CSS values, put into its stylesheet. `header…`: the header's title and arrows
 * (`Accentuated`: with `accentuateHeader`); `cell…`: the items of a sheet; `button…`: the radius of the cells, the
 * header's buttons and the time's boxes and options. Ready ones: `createDatePickerTheme()`,
 * a UI library's from its kit (`createMantineDatePickerTheme()` of `@local/mantine-kit/themes`).
 */
type DatePickerTheme = {
  backgroundColor: string;
  /** The lines between the sheets and above the time rows, the frame of AM/PM. */
  borderColor: string;
  buttonBorderRadius: string;
  cellAdjacentDisabledTextColor: string;
  cellAdjacentTextColor: string;
  /** Today's. */
  cellCurrentTextColor: string;
  cellDisabledTextColor: string;
  /** The weekend columns. */
  cellHighlightedBackgroundColor: string;
  cellHoverBackgroundColor: string;
  cellHoverTextColor: string;
  /** Inside a range, and inside the range the pointer proposes. */
  cellInRangeBackgroundColor: string;
  cellSelectedBackgroundColor: string;
  cellSelectedHoverBackgroundColor: string;
  cellSelectedTextColor: string;
  focusRingColor: string;
  fontFamily: string;
  /** The base size: everything else is relative to it (`em`). */
  fontSize: string;
  headerAccentuatedActiveBackgroundColor: string;
  headerAccentuatedActiveTextColor: string;
  headerAccentuatedBackgroundColor: string;
  headerAccentuatedHoverBackgroundColor: string;
  headerAccentuatedHoverTextColor: string;
  headerAccentuatedTextColor: string;
  headerActiveBackgroundColor: string;
  headerActiveTextColor: string;
  headerBackgroundColor: string;
  headerHoverBackgroundColor: string;
  headerHoverTextColor: string;
  headerTextColor: string;
  textColor: string;
};
