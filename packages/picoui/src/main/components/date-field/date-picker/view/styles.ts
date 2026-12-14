import type { DatePickerTheme } from '../index.js';

export { getStyleSheet, getStyleText, SHEET_WIDTH_EM };

// The least width of a sheet, in `em` of the picker: the picker shows as many sheets as fit (`maxSheetCount`).
const SHEET_WIDTH_EM = 17.5;

// Our CSS with the theme's values put in, followed by the extra `styles` of a picker.
function getStyleText(theme: DatePickerTheme, styles: string): string {
  const css = CSS.replace(/var\(--param-([a-z-]+)\)/g, (_, name: string) => {
    const key = name.replace(/-([a-z])/g, (_dash, letter: string) => letter.toUpperCase());

    return theme[key as keyof DatePickerTheme];
  });

  return styles === '' ? css : `${css}\n${styles}`;
}

// The stylesheet per text, shared by every picker with the same theme and `styles` (`adoptedStyleSheets`).
const styleSheets = new Map<string, CSSStyleSheet>();

function getStyleSheet(theme: DatePickerTheme, styles: string): CSSStyleSheet {
  const text = getStyleText(theme, styles);
  let sheet = styleSheets.get(text);

  if (sheet === undefined) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(text);
    styleSheets.set(text, sheet);
  }

  return sheet;
}

// The look comes from the theme: each `var(--param-…)` is replaced by its value (`cell-selected-background-color` is
// `cellSelectedBackgroundColor`) before the browser sees the CSS, so the picker has no custom properties.
const CSS = /* css */ `
  :host {
    display: inline-block;
  }

  :host([hidden]) {
    display: none;
  }

  .cal-base {
    display: flex;
    flex-direction: column;
    color: var(--param-text-color);
    background-color: var(--param-background-color);
    font-family: var(--param-font-family);
    font-size: var(--param-font-size);
    user-select: none;
    min-width: ${SHEET_WIDTH_EM}em;
    min-height: 14.5em;
  }
  
  .cal-base * {
    box-sizing: border-box;
  }

  /* The sheets side by side without a gap, as many as fit (the picker measures; see SHEET_WIDTH_EM). */
  .cal-panes {
    display: flex;
    flex-grow: 1;
    /* Clips the line before the first sheet (see .cal-pane). */
    overflow: hidden;
  }

  /* A thin line between the sheets: at each sheet's start, which is moved out by the line's width, so the first sheet
     has its line outside, clipped. The line lies on the last pixel of the sheet before:
     a layer of its own above that sheet's cells, which are positioned and would cover it where they have a
     background (the weekend, a selection). */
  .cal-pane {
    position: relative;
    display: flex;
    flex-direction: column;
    flex: 1 1 ${SHEET_WIDTH_EM}em;
    /* So a picker without a width of its own (in a popover) is as wide as its sheets, which the measuring then keeps.
       The 1px makes up for the margin. */
    min-width: calc(${SHEET_WIDTH_EM}em + 1px);
    margin-inline-start: -1px;
  }

  .cal-pane::before {
    content: '';
    position: absolute;
    z-index: 1;
    inset-block: 0;
    inset-inline-start: 0;
    border-inline-start: 1px solid var(--param-border-color);
    pointer-events: none;
  }

  .cal-view--month .cal-sheet {
    min-height: 10em;
  }

  .cal-view--year .cal-sheet,
  .cal-view--decade .cal-sheet {
    min-height: 7em;
  }

  .cal-view--century .cal-sheet {
    min-height: 10em;
  }

  /* calendar sheet and sheet header */

  .cal-header {
    display: grid;
    grid-template-columns: min-content auto min-content;
    align-items: stretch;
    color: var(--param-header-text-color);
    background-color: var(--param-header-background-color);
  }

  .cal-header--accentuated {
    position: relative;
    color: var(--param-header-accentuated-text-color);
    background-color: var(--param-header-accentuated-background-color);
  }

  /* The line between the sheets (see .cal-pane) across an accentuated header: tone in tone, a darker accent, not the
     light border color. Clipped before the first sheet of a row, like the line itself. */
  .cal-header--accentuated::before {
    content: '';
    position: absolute;
    z-index: 2;
    inset-block: 0;
    inset-inline-start: 0;
    border-inline-start: 1px solid var(--param-header-accentuated-active-background-color);
    pointer-events: none;
  }

  .cal-title:not(.cal-title--disabled),
  .cal-prev:not(.cal-prev--disabled),
  .cal-next:not(.cal-next--disabled) {
    cursor: pointer;
  }

  /* The picker's usual radius, so the hover and pressed fills below read as
     rounded chips like everything else here rather than square blocks. Set
     unconditionally rather than inside :hover — a radius with no background is
     invisible, and this way it covers the pressed state too, including the
     touch and keyboard cases where :active fires without :hover.
     Only the non-accentuated header: there the fills sit on a plain background,
     whereas an accentuated header is itself a filled bar edge to edge. */
  .cal-header:not(.cal-header--accentuated)
    > :where(
      .cal-title:not(.cal-title--disabled),
      .cal-prev:not(.cal-prev--disabled),
      .cal-next:not(.cal-next--disabled)
    ) {
    border-radius: var(--param-button-border-radius);
  }

  .cal-header:not(.cal-header--accentuated)
    > :where(
      .cal-title:not(.cal-title--disabled),
      .cal-prev:not(.cal-prev--disabled),
      .cal-next:not(.cal-next--disabled)
    ):hover {
    color: var(--param-header-hover-text-color);
    background-color: var(--param-header-hover-background-color);
  }
  
  .cal-header:not(.cal-header--accentuated)
    > :where(
      .cal-title:not(.cal-title--disabled),
      .cal-prev:not(.cal-prev--disabled),
      .cal-next:not(.cal-next--disabled)
    ):active {
    color: var(--param-header-active-text-color);
    background-color: var(--param-header-active-background-color);
  }


  .cal-header--accentuated
    > :where(
      .cal-title:not(.cal-title--disabled),
      .cal-prev:not(.cal-prev--disabled),
      .cal-next:not(.cal-next--disabled)
    ):hover {
    color: var(--param-header-accentuated-hover-text-color);
    background-color: var(--param-header-accentuated-hover-background-color);
  }

  .cal-header--accentuated
    > :where(
      .cal-title:not(.cal-title--disabled),
      .cal-prev:not(.cal-prev--disabled),
      .cal-next:not(.cal-next--disabled)
    ):active {
    color: var(--param-header-accentuated-active-text-color);
    background-color: var(--param-header-accentuated-active-background-color);
  }

  .cal-title {
    text-align: center;
    text-transform: capitalize;
  }

  /* Buttons without a look of their own: the header's. */
  .cal-title,
  .cal-prev,
  .cal-next {
    margin: 0;
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 0.15em 0.5em;
  }

  .cal-prev--disabled,
  .cal-next--disabled {
    visibility: hidden;
  }

  /* The wrappers of the markup and the rows of the grid (for assistive tech) take no room: the sheet stays one CSS
     grid. */
  .cal-content,
  .cal-row {
    display: contents;
  }

  /* Read by screen readers, not seen. */
  .cal-live {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .cal-title:focus-visible,
  .cal-prev:focus-visible,
  .cal-next:focus-visible,
  .cal-cell:focus-visible {
    outline: 2px solid var(--param-focus-ring-color);
    outline-offset: -2px;
  }

  .cal-sheet {
    display: grid;
    grid-template-rows: auto;
    align-items: stretch;
    flex-grow: 1;
  }

  .cal-column-name {
    text-align: center;
    padding: 0.3em 0.25em;
    font-size: 90%;
    text-transform: capitalize;
  }

  .cal-column-name--highlighted {
    background-color: var(--param-cell-highlighted-background-color);
  }

  .cal-row-name {
    align-self: center;
    text-align: center;
    min-width: 2em;
    font-size: 75%;
    padding: 0.125em;
  }

  .cal-cell--highlighted {
    background-color: var(--param-cell-highlighted-background-color);
  }

  .cal-cell {
    /* Positioning context for the fill layer below. */
    position: relative;
    display: flex;
    flex-grow: 1;
    justify-content: center;
    align-items: center;
    justify-items: stretch;
    padding: 0.1em 0.45em;
    text-transform: capitalize;
    hyphens: auto;
  }

  /* Rounded to match the selected cell below — the two sit directly against
     each other in the grid, so a square hover next to a rounded selection reads
     as two different shape languages. The weekend and selection-range tints are
     deliberately left square: those are column and row *bands*, not cells, and
     the range already rounds its own outer ends. */
  .cal-cell:not(.cal-cell--disabled):not(.cal-cell--selected):hover {
    color: var(--param-cell-hover-text-color);
  }

  .cal-cell:not(.cal-cell--disabled):not(.cal-cell--selected):hover::before {
    background-color: var(--param-cell-hover-background-color);
  }

  /* The selection/hover fill is painted by this layer rather than by the cell's
     own background, because the two need different shapes: the weekend column
     tint is a full-bleed square that must run edge to edge, while the fill is a
     rounded chip. One element can't do both — border-radius clips every one of
     an element's background layers identically — so the tint stays on the cell
     and the fill sits on top of it here.
     The weekend tint on the cell stays square. Only this layer is rounded, and
     the joined-edge rules below square its corners. */
  .cal-cell::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: var(--param-button-border-radius);
  }

  /* Above the fill layer. Both are positioned with z-index auto, so paint order
     is DOM order and ::before comes first — but the text needs a position for
     that to apply to it at all. */
  /* Centred, also the two lines of a month with its year above. */
  .cal-cell-text {
    position: relative;
    text-align: center;
  }

  /* The year above a month in the year view: small and lighter. */
  .cal-cell-year {
    font-size: 70%;
    line-height: 1;
    opacity: 60%;
  }

  .cal-cell:not(.cal-cell--disabled) {
    cursor: pointer;
  }

  .cal-cell--selected:not(.cal-cell--disabled) {
    color: var(--param-cell-selected-text-color);
  }

  .cal-cell--selected:not(.cal-cell--disabled)::before {
    background-color: var(--param-cell-selected-background-color);
  }

  .cal-cell--selected:not(.cal-cell--disabled):hover::before {
    background-color: var(--param-cell-selected-hover-background-color);
  }

  .cal-cell--disabled {
    cursor: not-allowed;
    color: var(--param-cell-disabled-text-color);
  }

  .cal-cell--disabled.cal-cell--adjacent > .cal-cell-text {
    opacity: 10%;
  }

  .cal-cell--adjacent:not(.cal-cell--disabled):not(.cal-cell--selected) {
    color: var(--param-cell-adjacent-text-color);
  }

  .cal-cell--adjacent.cal-cell--disabled {
    color: var(--param-cell-adjacent-disabled-text-color);
  }

  .cal-cell--current {
    font-weight: 600;
  }
  
  .cal-cell--current:not(.cal-cell--selected):not(.cal-cell--disabled) {
    color: var(--param-cell-current-text-color);
  }

  /* Ink follows the fill, not the cell's other roles. Anything wearing the light
     fill — selection range, the range being proposed, or hover — takes the dark
     text colour, and anything wearing the dark fill takes the light one (see
     .cal-cell--selected above, the only rule that colours a selected cell).
     Four selector units deep so these outrank the adjacent and current rules
     above, which are three, rather than depending on source order to break a
     tie. Disabled cells are deliberately excluded: their low contrast is what
     marks them unavailable, and a disabled day can legitimately sit inside a
     range (disable-weekends plus a range spanning a weekend). */
  .cal-cell.cal-cell--in-selection-range:not(.cal-cell--selected):not(.cal-cell--disabled),
  .cal-cell.cal-cell--in-pending-range:not(.cal-cell--selected):not(.cal-cell--disabled),
  .cal-cell:not(.cal-cell--selected):not(.cal-cell--disabled):hover {
    color: var(--param-cell-hover-text-color);
  }

  .cal-cell--in-selection-range:not(.cal-cell--selected)::before,
  .cal-cell--in-pending-range:not(.cal-cell--selected)::before {
    background-color: var(--param-cell-in-range-background-color);
  }

  /* Where a filled cell touches another one, the shared edge is squared off, so
     a run of them reads as a single region instead of a row of rounded tiles
     with notches between them. Both axes: horizontally along a week, and
     vertically between the same weekday in consecutive weeks. Applies to every
     fill — selected, selection range, and hover.
     They follow the rule that rounds the layer, so they win at the same specificity.
     Logical corners (start-start = top-left in LTR, top-right in RTL) so this
     holds in an RTL sheet, where the previous item in reading order sits to the
     visual right. */
  .cal-cell--joined-inline-start::before {
    border-start-start-radius: 0;
    border-end-start-radius: 0;
  }

  .cal-cell--joined-inline-end::before {
    border-start-end-radius: 0;
    border-end-end-radius: 0;
  }

  .cal-cell--joined-block-start::before {
    border-start-start-radius: 0;
    border-start-end-radius: 0;
  }

  .cal-cell--joined-block-end::before {
    border-end-start-radius: 0;
    border-end-end-radius: 0;
  }

  /* time rows: under the sheet (a mode with a date and a time), or alone (a time mode) */

  .cal-time-rows {
    display: flex;
    flex-direction: column;
    gap: 0.25em;
    margin-block-start: 0.5em;
    padding-block-start: 0.5em;
    border-block-start: 1px solid var(--param-border-color);
  }

  .cal-view--time {
    min-height: auto;
  }

  .cal-view--time .cal-time-rows {
    margin: 0;
    padding: 0.5em;
    border: none;
  }

  .cal-time-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.75em;
  }

  .cal-time-label {
    min-width: 3em;
    opacity: 0.75;
  }

  .cal-time-rows--side-by-side {
    flex-direction: row;
    justify-content: center;
    align-items: center;
    gap: 0.4em;
  }

  .cal-time-rows--side-by-side .cal-time-row {
    flex-direction: column;
    gap: 0.15em;
  }

  /* The dash in line with the boxes, not with the dates below them. */
  .cal-time-range-dash {
    align-self: flex-start;
    margin-block-start: 0.35em;
    opacity: 0.5;
  }

  .cal-time-date {
    font-size: 0.8em;
    opacity: 0.75;
    white-space: nowrap;
  }

  .cal-time-rows--compact :is(.cal-time-digits, .cal-time-separator) {
    font-size: 1.25em;
  }

  .cal-time-rows--compact .cal-time-selector {
    gap: 0.2em;
  }

  .cal-time-rows--compact .cal-time-meridiem {
    flex-direction: row;
    margin-inline-start: 0.2em;
  }

  .cal-time-rows--compact .cal-time-meridiem-option {
    padding: 0.1em 0.3em;
    font-size: 0.75em;
  }

  .cal-time-rows--compact .cal-time-meridiem-option + .cal-time-meridiem-option {
    border-block-start: none;
    border-inline-start: 1px solid var(--param-border-color);
  }

  /* time selector: two digit boxes (hour, minute) and an AM/PM switch, see #renderTimeSelector; larger in a time mode */

  .cal-time-selector {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 0.4em;
  }

  /* A box with a tinted fill, the accent's when it has the focus. */
  .cal-time-digits {
    box-sizing: border-box;
    width: 2.2em;
    padding: 0.1em 0;
    border: none;
    border-radius: var(--param-button-border-radius);
    background-color: var(--param-cell-highlighted-background-color);
    color: inherit;
    font: inherit;
    font-size: 1.5em;
    font-variant-numeric: tabular-nums;
    text-align: center;
    caret-color: var(--param-focus-ring-color);
  }

  .cal-time-digits:hover {
    background-color: var(--param-cell-hover-background-color);
  }

  .cal-time-digits:focus {
    background-color: var(--param-cell-in-range-background-color);
  }

  .cal-time-digits:focus-visible {
    outline: 2px solid var(--param-focus-ring-color);
    outline-offset: 1px;
  }

  .cal-time-separator {
    font-size: 1.5em;
    opacity: 0.5;
  }

  .cal-view--time :is(.cal-time-digits, .cal-time-separator) {
    font-size: 2.25em;
  }

  .cal-time-meridiem {
    display: flex;
    flex-direction: column;
    margin-inline-start: 0.4em;
    border: 1px solid var(--param-border-color);
    border-radius: var(--param-button-border-radius);
    overflow: hidden;
  }

  .cal-time-meridiem-option {
    padding: 0.1em 0.5em;
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 0.85em;
    cursor: pointer;
  }

  .cal-time-meridiem-option + .cal-time-meridiem-option {
    border-block-start: 1px solid var(--param-border-color);
  }

  .cal-time-meridiem-option:hover {
    background-color: var(--param-cell-hover-background-color);
  }

  .cal-time-meridiem-option--selected,
  .cal-time-meridiem-option--selected:hover {
    background-color: var(--param-cell-selected-background-color);
    color: var(--param-cell-selected-text-color);
    cursor: default;
  }

  .cal-time-meridiem-option:focus-visible {
    outline: 2px solid var(--param-focus-ring-color);
    outline-offset: -2px;
  }

  /* Room between the header and the sheet below it. */
  .cal-header {
    margin-block-end: 0.0625em;
  }
`;
