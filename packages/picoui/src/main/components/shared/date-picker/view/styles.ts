import type { DatePickerTheme } from '../api/theme.js';

export { SHEET_WIDTH_EM, styleSheetOf, styleTextOf };

// The least width of a sheet, in `em` of the picker's text: the picker shows as many sheets as fit.
const SHEET_WIDTH_EM = 17.5;

// The picker's stylesheet, in the shadow root of its container. Its look is the theme's: a `var(--param-…)` is the
// place of the theme's value of that name (`--param-cell-hover-text-color`: `cellHoverTextColor`), which
// `styleTextOf` puts in before the browser sees the CSS. So the picker defines and reads no custom property.
const pickerCss = /* css */ `
  :host {
    display: inline-block;
  }

  :host([hidden]) {
    display: none;
  }

  /* The element the picker renders into. Its font size is the base of every size (em). */
  .base {
    position: relative;
    min-width: ${SHEET_WIDTH_EM}em;
    background-color: var(--param-background-color);
    color: var(--param-text-color);
    font-family: var(--param-font-family);
    font-size: var(--param-font-size);
    user-select: none;

    & * {
      box-sizing: border-box;
    }
  }

  .picker {
    display: flex;
    flex-direction: column;
  }

  /* Read by screen readers, not seen. */
  .live {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* The sheets side by side, as many as fit (the picker measures, see SHEET_WIDTH_EM), with a thin line between
     two of them and room on both sides of it. */
  .sheets {
    display: flex;
    min-height: 14.5em;
  }

  .sheet {
    display: flex;
    flex: 1 1 ${SHEET_WIDTH_EM}em;
    flex-direction: column;
    /* A picker without a width of its own (in a popover) is as wide as its sheets. */
    min-width: ${SHEET_WIDTH_EM}em;

    & + & > :is(.header, .grid) {
      border-inline-start: 1px solid var(--param-border-color);
    }

    & + & > .header--accentuated {
      border-inline-start-color: var(--param-header-accentuated-active-background-color);
    }

    /* Room on both sides of that line: the days of two sheets do not touch it. */
    &:has(+ &) > .grid {
      padding-inline-end: 0.5em;
    }

    & + & > .grid {
      padding-inline-start: 0.5em;
    }
  }

  /* The header: an arrow, the title, an arrow. */

  .header {
    display: grid;
    grid-template-columns: min-content auto min-content;
    margin-block-end: 1px;
    background-color: var(--param-header-background-color);
    color: var(--param-header-text-color);
  }

  .arrow,
  .title {
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0;
    padding: 0.15em 0.5em;
    border: none;
    border-radius: var(--param-button-border-radius);
    background: none;
    color: inherit;
    font: inherit;
    text-transform: capitalize;

    &:not([aria-disabled]) {
      cursor: pointer;
    }

    &:not([aria-disabled]):hover {
      background-color: var(--param-header-hover-background-color);
      color: var(--param-header-hover-text-color);
    }

    &:not([aria-disabled]):active {
      background-color: var(--param-header-active-background-color);
      color: var(--param-header-active-text-color);
    }

    &:focus-visible {
      outline: 2px solid var(--param-focus-ring-color);
      outline-offset: -2px;
    }
  }

  /* An arrow that leads nowhere is dimmed; one that is on another sheet only keeps its room. */
  .arrow[aria-disabled] > svg {
    opacity: 0.3;
  }

  .arrow--elsewhere {
    visibility: hidden;
  }

  /* From right to left the arrows point the other way. */
  .arrow:dir(rtl) > svg {
    transform: scaleX(-1);
  }

  /* The header as one bar, edge to edge. */
  .header--accentuated {
    background-color: var(--param-header-accentuated-background-color);
    color: var(--param-header-accentuated-text-color);

    & > :is(.arrow, .title) {
      border-radius: 0;

      &:not([aria-disabled]):hover {
        background-color: var(--param-header-accentuated-hover-background-color);
        color: var(--param-header-accentuated-hover-text-color);
      }

      &:not([aria-disabled]):active {
        background-color: var(--param-header-accentuated-active-background-color);
        color: var(--param-header-accentuated-active-text-color);
      }

      /* In the bar's text color: a ring in the bar's own color would not show. */
      &:focus-visible {
        outline-color: var(--param-header-accentuated-text-color);
      }
    }
  }

  /* The grid. Its rows are only there for assistive tech: all cells are items of the one grid. */

  .grid {
    display: grid;
    flex-grow: 1;
  }

  /* A sheet of days always has room for six weeks below the days of the week, whatever its month has (four to
     six): a week is as high in every month, so the rows of sheets side by side are on one line, and a sheet's rows
     do not move when its month changes. */
  .grid--days {
    grid-template-rows: auto repeat(6, 1fr);
  }

  .row {
    display: contents;
  }

  .column-header {
    padding: 0.3em 0.15em;
    font-size: 90%;
    text-align: center;
    text-transform: capitalize;
  }

  .row-header {
    align-self: center;
    min-width: 2em;
    padding: 0.125em;
    font-size: 75%;
    text-align: center;
  }

  /* The weekend's column: its header, its cells and its empty places. */
  .weekend {
    background-color: var(--param-cell-highlighted-background-color);
  }

  /* A cell. Its fill (hovered, chosen, in a range) is a layer of its own, rounded, a hair lower than the cell: so
     the weekend's tint behind it stays a square band, and the fills of two rows do not touch. */

  .cell {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0.1em 0.45em;
    text-transform: capitalize;
    cursor: pointer;

    &::before {
      content: '';
      position: absolute;
      inset: 1px 0;
      border-radius: var(--param-button-border-radius);
    }

    &:focus-visible {
      outline: 2px solid var(--param-focus-ring-color);
      outline-offset: -2px;
    }
  }

  /* Above the fill. */
  .cell-text {
    position: relative;
    text-align: center;
  }

  /* The year above a month or a quarter: small and lighter. */
  .cell-year {
    display: block;
    font-size: 70%;
    line-height: 1;
    opacity: 0.6;
  }

  .cell--outside {
    color: var(--param-cell-adjacent-text-color);
  }

  .cell--today {
    color: var(--param-cell-current-text-color);
    font-weight: 600;
  }

  /* The text follows the fill: on a range's light fill it has the color it has on the pointer's. */
  .cell--in-range {
    color: var(--param-cell-hover-text-color);

    &::before {
      background-color: var(--param-cell-in-range-background-color);
    }
  }

  .cell:not(.cell--chosen, .cell--disabled):hover {
    color: var(--param-cell-hover-text-color);

    &::before {
      background-color: var(--param-cell-hover-background-color);
    }
  }

  .cell--chosen:not(.cell--disabled) {
    color: var(--param-cell-selected-text-color);

    &::before {
      background-color: var(--param-cell-selected-background-color);
    }

    &:hover::before {
      background-color: var(--param-cell-selected-hover-background-color);
    }
  }

  /* A disabled cell can be in a range (a disabled weekend): it keeps the range's fill, and its own pale text. */
  .cell--disabled {
    color: var(--param-cell-disabled-text-color);
    cursor: not-allowed;

    &.cell--outside {
      color: var(--param-cell-adjacent-disabled-text-color);
    }
  }

  /* Filled cells side by side are one bar: no corners between two of them. */
  .cell:is(.cell--chosen, .cell--in-range) {
    & + &::before {
      border-start-start-radius: 0;
      border-end-start-radius: 0;
    }

    &:has(+ &)::before {
      border-start-end-radius: 0;
      border-end-end-radius: 0;
    }
  }

  /* A week mode: a row is chosen as a whole, so the pointer fills all of it, as one bar. */
  .grid--weeks {
    & .row:hover > .cell:not(.cell--chosen, .cell--disabled) {
      color: var(--param-cell-hover-text-color);

      &::before {
        background-color: var(--param-cell-hover-background-color);
      }
    }

    & .cell + .cell::before {
      border-start-start-radius: 0;
      border-end-start-radius: 0;
    }

    & .cell:has(+ .cell)::before {
      border-start-end-radius: 0;
      border-end-end-radius: 0;
    }
  }

  /* The time rows: below the sheets (a mode of dates with times), or alone (a time mode). */

  .times {
    display: flex;
    flex-direction: column;
    gap: 0.25em;
    margin-block-start: 0.5em;
    padding-block-start: 0.5em;
    border-block-start: 1px solid var(--param-border-color);
  }

  .time {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.75em;
  }

  .time-label {
    min-width: 3em;
    opacity: 0.75;
  }

  .time-boxes {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.4em;
  }

  /* A box of two digits, filled like a cell: tinted like a weekend, under the pointer like a cell there, and
     while it has the focus like a cell inside a range. */
  .digits {
    width: 2.2em;
    padding: 0.1em 0;
    border: none;
    border-radius: var(--param-button-border-radius);
    background-color: var(--param-cell-highlighted-background-color);
    color: inherit;
    caret-color: var(--param-focus-ring-color);
    font: inherit;
    font-size: 1.5em;
    font-variant-numeric: tabular-nums;
    text-align: center;

    &:hover {
      background-color: var(--param-cell-hover-background-color);
      color: var(--param-cell-hover-text-color);
    }

    &:focus {
      background-color: var(--param-cell-in-range-background-color);
      color: var(--param-cell-hover-text-color);
    }

    &:focus-visible {
      outline: 2px solid var(--param-focus-ring-color);
      outline-offset: 1px;
    }
  }

  .time-colon {
    font-size: 1.5em;
    opacity: 0.5;
  }

  /* AM and PM, one above the other; the chosen one like a chosen cell. */
  .meridiem {
    display: flex;
    flex-direction: column;
    margin-inline-start: 0.4em;
    border: 1px solid var(--param-border-color);
    border-radius: var(--param-button-border-radius);
    overflow: hidden;
  }

  .meridiem-option {
    padding: 0.1em 0.5em;
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 0.85em;
    cursor: pointer;

    & + & {
      border-block-start: 1px solid var(--param-border-color);
    }

    &:hover {
      background-color: var(--param-cell-hover-background-color);
      color: var(--param-cell-hover-text-color);
    }

    &:focus-visible {
      outline: 2px solid var(--param-focus-ring-color);
      outline-offset: -2px;
    }
  }

  .meridiem-option--chosen,
  .meridiem-option--chosen:hover {
    background-color: var(--param-cell-selected-background-color);
    color: var(--param-cell-selected-text-color);
    cursor: default;
  }

  /* Below the sheets: smaller boxes. */
  .times--compact {
    & :is(.digits, .time-colon) {
      font-size: 1.25em;
    }

    & .time-boxes {
      gap: 0.2em;
    }

    & .meridiem {
      margin-inline-start: 0.2em;
    }

    & .meridiem-option {
      padding: 0 0.3em;
      font-size: 0.7em;
    }
  }

  /* One time below the sheets: AM and PM side by side. (A range's two times keep them one above the other, so both
     times fit into the width of a sheet.) */
  .times--compact:not(.times--side-by-side) {
    & .meridiem {
      flex-direction: row;
    }

    & .meridiem-option {
      padding: 0.1em 0.3em;
      font-size: 0.75em;
    }

    & .meridiem-option + .meridiem-option {
      border-block-start: none;
      border-inline-start: 1px solid var(--param-border-color);
    }
  }

  /* A range's two times side by side, a dash between them, each with its date below it. */
  .times--side-by-side {
    flex-direction: row;
    align-items: center;
    justify-content: center;
    gap: 0.4em;

    & .time {
      flex-direction: column;
      gap: 0.15em;
    }

    & .digits {
      width: 2em;
    }
  }

  /* In line with the boxes, not with the dates below them. */
  .time-dash {
    align-self: flex-start;
    margin-block-start: 0.35em;
    opacity: 0.5;
  }

  .time-date {
    font-size: 0.8em;
    opacity: 0.75;
    white-space: nowrap;
  }

  /* A time mode: only the time rows, larger. */
  .picker--times-only {
    & .times {
      margin: 0;
      padding: 0.5em;
      border: none;
    }

    & :is(.digits, .time-colon) {
      font-size: 2.25em;
    }
  }
`;

// The picker's CSS in a theme's look, followed by the app's extra `styles`.
function styleTextOf(theme: DatePickerTheme, styles: string): string {
  const css = pickerCss.replace(/var\(--param-([a-z-]+)\)/g, (_place, name: string) => themeValue(theme, name));

  return styles === '' ? css : `${css}\n${styles}`;
}

// The theme's value for a place of the stylesheet: `cell-hover-text-color` is its `cellHoverTextColor`.
function themeValue(theme: DatePickerTheme, name: string): string {
  const key = name.replace(/-([a-z])/g, (_dash, letter: string) => letter.toUpperCase());
  const value: unknown = Object.hasOwn(theme, key) ? theme[key as keyof DatePickerTheme] : undefined;

  if (typeof value !== 'string') {
    throw new TypeError(`The date picker's theme has no ${key}`);
  }

  return value;
}

// A stylesheet per text: every picker with the same theme (its values) and the same extra `styles` shares one.
const styleSheets = new Map<string, CSSStyleSheet>();

function styleSheetOf(text: string): CSSStyleSheet {
  return styleSheets.getOrInsertComputed(text, () => {
    const sheet = new CSSStyleSheet();

    sheet.replaceSync(text);

    return sheet;
  });
}
