import { isoText, isSameDay } from '../calendar/dates.js';
import type { CellState, SheetView } from '../model/picker-model.js';
import type { CalendarSheet, SheetCell } from '../model/sheets.js';
import type { PickerTextKey } from '../texts/en.js';
import { constant } from '../utils.js';
import type { HtmlText } from './html.js';
import { attr, classNames, html } from './html.js';

export type { SheetsContext };
export { renderSheets };

// What the sheets are rendered from, besides the sheets themselves.
type SheetsContext = Readonly<{
  view: SheetView;
  text: (key: PickerTextKey) => string;
  accentuateHeader: boolean;
  highlightToday: boolean;
  // Several periods can be chosen (a multi or a range mode).
  multiselectable: boolean;
  // The titles lead up a view.
  titlesLeadUp: boolean;
  // A week mode: a row is chosen as a whole.
  rowsAreWeeks: boolean;
  // The one cell in the tab order (its date).
  tabStop: Temporal.PlainDate | null;
  cellState: (cell: SheetCell) => CellState;
}>;

// The names of the header's arrows, per view.
const arrowTexts = constant(
  {
    month: { previous: 'navPreviousMonth', next: 'navNextMonth' },
    year: { previous: 'navPreviousYear', next: 'navNextYear' },
    decade: { previous: 'navPreviousDecade', next: 'navNextDecade' },
    century: { previous: 'navPreviousCentury', next: 'navNextCentury' },
  } as const satisfies Record<SheetView, Record<ArrowAction, PickerTextKey>>,
);

type ArrowAction = 'previous' | 'next';

const arrowIcons = constant({
  previous: icon(
    'M15 8a.5.5 0 0 0-.5-.5H2.707l3.147-3.146a.5.5 0 1 0-.708-.708l-4 4a.5.5 0 0 0 0 .708l4 4a.5.5 0 0 0 .708-.708L2.707 8.5H14.5A.5.5 0 0 0 15 8z',
  ),
  next: icon(
    'M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8z',
  ),
});

// The sheets side by side, each with its header and its grid. What the user can act on says so by `data-action`:
// `previous`, `next`, `parent` (a title, with `data-sheet`) and `cell` (with `data-date`).
function renderSheets(sheets: readonly CalendarSheet[], context: SheetsContext): HtmlText {
  return html`<div class="sheets">${
    sheets.map((sheet, index) =>
      html`<div class="sheet">${renderHeader(sheet, index, sheets.length, context)}${
        renderGrid(sheet, index, context)
      }</div>`
    )
  }</div>`;
}

// Three buttons: an arrow back on the first sheet, an arrow on on the last, the title between them. What leads
// nowhere is `aria-disabled`, not gone: it keeps the focus.
function renderHeader(sheet: CalendarSheet, index: number, sheetCount: number, context: SheetsContext): HtmlText {
  const { text, titlesLeadUp } = context;

  const arrow = (action: ArrowAction, onThisSheet: boolean, enabled: boolean) =>
    onThisSheet
      ? html`<button type="button" class="arrow" aria-label="${text(arrowTexts[context.view][action])}"${
        attr('data-action', enabled ? action : null)
      }${attr('aria-disabled', enabled ? null : 'true')}>${arrowIcons[action]}</button>`
      // The room of an arrow that is on another sheet, so the titles stay centred.
      : html`<span class="arrow arrow--elsewhere" aria-hidden="true">${arrowIcons[action]}</span>`;

  return html`<div class="${classNames({ header: true, 'header--accentuated': context.accentuateHeader })}">${
    arrow('previous', index === 0, sheet.hasPrevious)
  }<button type="button" class="title" id="${titleId(index)}" data-sheet="${index}"${
    attr('data-action', titlesLeadUp ? 'parent' : null)
  }${attr('aria-disabled', titlesLeadUp ? null : 'true')}>${sheet.title}</button>${
    arrow('next', index === sheetCount - 1, sheet.hasNext)
  }</div>`;
}

// A grid as in WAI-ARIA's date picker, named by the sheet's title. Its rows are `display: contents`, so all cells are
// in one CSS grid; its columns are only known here, so they are set inline.
function renderGrid(sheet: CalendarSheet, index: number, context: SheetsContext): HtmlText {
  const { cells, columnCount, columns, rowHeaders } = sheet;
  const gridColumns = `${rowHeaders.length > 0 ? 'min-content ' : ''}repeat(${columnCount}, 1fr)`;

  const rows = Array.from({ length: cells.length / columnCount }, (_, row) => {
    const rowHeader = rowHeaders[row];

    return html`<div class="row" role="row">${
      rowHeader === undefined ? null : html`<div class="row-header" role="rowheader">${rowHeader}</div>`
    }${
      cells.slice(row * columnCount, (row + 1) * columnCount).map((cell, column) =>
        cell === null ? renderEmptyPlace(columns[column]?.weekend ?? false) : renderCell(cell, sheet, context)
      )
    }</div>`;
  });

  return html`<div class="${
    classNames({ grid: true, 'grid--days': sheet.cellUnit === 'day', 'grid--weeks': context.rowsAreWeeks })
  }" role="grid" aria-labelledby="${titleId(index)}"${
    attr('aria-multiselectable', context.multiselectable ? 'true' : null)
  } style="grid-template-columns: ${gridColumns};">${renderColumnHeaders(sheet, context)}${rows}</div>`;
}

// The days of the week above their columns, and the name of the column of the week numbers.
function renderColumnHeaders({ columns, rowHeaders }: CalendarSheet, { text }: SheetsContext): HtmlText | null {
  if (columns.length === 0) {
    return null;
  }

  return html`<div class="row" role="row">${
    rowHeaders.length === 0 ? null : html`<div role="columnheader" aria-label="${text('weekNumberHeader')}"></div>`
  }${
    columns.map((column) =>
      html`<div class="${
        classNames({ 'column-header': true, weekend: column.weekend })
      }" role="columnheader" aria-label="${column.label}">${column.text}</div>`
    )
  }</div>`;
}

function renderCell(cell: SheetCell, sheet: CalendarSheet, context: SheetsContext): HtmlText {
  const { chosen, inRange, inProposedRange } = context.cellState(cell);
  const isTabStop = context.tabStop !== null && isSameDay(cell.date, context.tabStop);
  // A month and a quarter have their year above them, small; it is the sheet's title.
  const year = sheet.cellUnit === 'month' || sheet.cellUnit === 'quarter' ? sheet.title : null;

  const classes = classNames({
    cell: true,
    weekend: cell.weekend,
    'cell--outside': cell.outside,
    'cell--today': context.highlightToday && cell.today,
    'cell--in-range': inRange || inProposedRange,
    'cell--chosen': chosen,
    'cell--disabled': cell.disabled,
  });

  // A disabled cell takes no focus and has no action. Only as the tab stop it takes the focus: when every cell is
  // disabled, the grid still has one.
  return html`<div class="${classes}" role="gridcell"${
    attr('tabindex', isTabStop ? 0 : cell.disabled ? null : -1)
  } aria-label="${cell.label}" aria-selected="${String(chosen || inRange)}"${
    attr('aria-disabled', cell.disabled ? 'true' : null)
  }${attr('aria-current', cell.today ? 'date' : null)} data-date="${isoText(cell.date)}"${
    attr('data-action', cell.disabled ? null : 'cell')
  }><span class="cell-text">${
    year === null ? null : html`<span class="cell-year">${year}</span>`
  }${cell.text}</span></div>`;
}

// The place of a cell that is not shown: a day of the month before or after.
function renderEmptyPlace(weekend: boolean): HtmlText {
  return html`<div${attr('class', weekend ? 'weekend' : null)} role="gridcell"></div>`;
}

function titleId(sheetIndex: number): string {
  return `title-${sheetIndex}`;
}

function icon(path: string): HtmlText {
  return html`<svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" d="${path}"></path></svg>`;
}
