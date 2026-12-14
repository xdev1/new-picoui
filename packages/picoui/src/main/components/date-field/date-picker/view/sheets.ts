import type { CalendarItem, CalendarSheet } from '../core/calendar.js';
import { constant } from '../core/utils.js';
import type { DatePickerTextKey } from '../index.js';
import type { HtmlText, HtmlValue } from './html.js';
import { attr, classMap, html } from './html.js';
import { ARROW_LEFT_ICON, ARROW_RIGHT_ICON } from './icons.js';

export type { CellState, SheetsContext };
export { renderSheets };

// How a cell is painted. `filled`: it has a fill (selected, in a range, hovered), which joins the fills of its
// neighbours.
type CellState = Readonly<{
  selected: boolean;
  inRange: boolean;
  inPendingRange: boolean;
  filled: boolean;
}>;

// What the sheets are rendered from, besides the sheets themselves.
type SheetsContext = Readonly<{
  getText: (key: DatePickerTextKey) => string;
  accentuateHeader: boolean;
  highlightCurrent: boolean;
  multiselectable: boolean;
  // The title of the top view leads nowhere.
  parentViewDisabled: boolean;
  // The one cell in the tab order (its `positionId`).
  isTabStop: (item: CalendarItem) => boolean;
  // Whether an item has a cell of its own (an empty cell else).
  isShown: (item: CalendarItem) => boolean;
  cellState: (item: CalendarItem) => CellState;
}>;

// The labels of the header's arrows per view.
const ARROW_TEXTS = constant<Readonly<Record<CalendarSheet['type'], readonly [DatePickerTextKey, DatePickerTextKey]>>>({
  month: ['navPreviousMonth', 'navNextMonth'],
  year: ['navPreviousYear', 'navNextYear'],
  decade: ['navPreviousDecade', 'navNextDecade'],
  century: ['navPreviousCentury', 'navNextCentury'],
});

// The sheets side by side, each with its header.
function renderSheets(sheets: readonly CalendarSheet[], context: SheetsContext): HtmlText {
  return html`<div class="cal-panes">${
    sheets.map((sheet, index) =>
      html`<div class="cal-pane">${renderHeader(sheet, index, sheets.length, context)}${
        renderGrid(sheet, index, context)
      }</div>`
    )
  }</div>`;
}

// Buttons: the arrows on the first and the last sheet (an empty place on the others), a title on each. An arrow
// without a sheet there, and the title of the top view, are `aria-disabled` (they keep their focus).
function renderHeader(sheet: CalendarSheet, sheetIndex: number, sheetCount: number, context: SheetsContext): HtmlText {
  const { getText, parentViewDisabled } = context;
  const [previousText, nextText] = ARROW_TEXTS[sheet.type];
  const first = sheetIndex === 0;
  const last = sheetIndex === sheetCount - 1;
  const previous = first && !!sheet.previous;
  const next = last && !!sheet.next;
  const previousClasses = classMap({ 'cal-prev': true, 'cal-prev--disabled': !previous });
  const nextClasses = classMap({ 'cal-next': true, 'cal-next--disabled': !next });

  const button = (classes: string, action: string, enabled: boolean, label: string | null, content: HtmlValue) =>
    html`<button type="button" class="${classes}" data-focus="${
      action === 'parent' ? `parent:${sheetIndex}` : action
    }"${attr('data-action', enabled ? action : null)}${attr('aria-disabled', enabled ? null : 'true')}${
      attr('aria-label', label)
    }${
      attr('id', action === 'parent' ? `cal-title-${sheetIndex}` : null)
    } data-sheet="${sheetIndex}">${content}</button>`;

  // The place of an arrow that is on another sheet: the same width, so the titles stay centred.
  const empty = (classes: string, icon: HtmlText) => html`<span class="${classes}" aria-hidden="true">${icon}</span>`;

  return html`<div class="${classMap({ 'cal-header': true, 'cal-header--accentuated': context.accentuateHeader })}">${
    first
      ? button(previousClasses, 'previous', previous, getText(previousText), ARROW_LEFT_ICON)
      : empty(previousClasses, ARROW_LEFT_ICON)
  }${
    button(
      classMap({ 'cal-title': true, 'cal-title--disabled': parentViewDisabled }),
      'parent',
      !parentViewDisabled,
      null,
      sheet.name,
    )
  }${
    last
      ? button(nextClasses, 'next', next, getText(nextText), ARROW_RIGHT_ICON)
      : empty(nextClasses, ARROW_RIGHT_ICON)
  }</div>`;
}

// A grid (WAI-ARIA's date picker) per sheet: rows of `display: contents`, so the CSS grid stays one. Its columns are
// only known at run time: the real property, inline.
function renderGrid(sheet: CalendarSheet, sheetIndex: number, context: SheetsContext): HtmlText {
  const rowNames = sheet.rowNames ?? [];
  const columns = `${rowNames.length > 0 ? 'min-content ' : ''}repeat(${sheet.columnCount}, 1fr)`;
  const filled = sheet.items.map((item) => context.isShown(item) && context.cellState(item).filled);
  const rows: HtmlText[] = [];

  for (let start = 0; start < sheet.items.length; start += sheet.columnCount) {
    const rowName = rowNames[start / sheet.columnCount];

    const cells = sheet.items.slice(start, start + sheet.columnCount).map((item, offset) =>
      renderCell(item, sheet, sheetIndex, start + offset, filled, context)
    );

    rows.push(
      html`<div class="cal-row" role="row">${
        rowName === undefined ? null : html`<div class="cal-meta-cell cal-row-name" role="rowheader">${rowName}</div>`
      }${cells}</div>`,
    );
  }

  return html`<div class="cal-sheet" role="grid" aria-labelledby="cal-title-${sheetIndex}"${
    attr('aria-multiselectable', context.multiselectable ? 'true' : null)
  } style="grid-template-columns: ${columns};">${renderColumnHeaders(sheet, context)}${rows}</div>`;
}

function renderColumnHeaders(sheet: CalendarSheet, context: SheetsContext): HtmlText | null {
  if (!sheet.columnNames?.length) {
    return null;
  }

  const weekColumn = sheet.rowNames?.length
    ? html`<div class="cal-meta-cell" role="columnheader" aria-label="${context.getText('weekNumberHeader')}"></div>`
    : null;

  return html`<div class="cal-row" role="row">${weekColumn}${
    sheet.columnNames.map((name, index) =>
      html`<div class="${
        classMap({
          'cal-meta-cell': true,
          'cal-column-name': true,
          'cal-column-name--highlighted': sheet.highlightedColumns?.includes(index),
        })
      }" role="columnheader"${attr('aria-label', sheet.columnLabels?.[index])}>${name}</div>`
    )
  }</div>`;
}

// A disabled cell has no action (no click, no hover), and the keyboard does not go there.
function renderCell(
  item: CalendarItem,
  sheet: CalendarSheet,
  sheetIndex: number,
  index: number,
  filled: readonly boolean[],
  context: SheetsContext,
): HtmlText {
  if (!context.isShown(item)) {
    const highlighted = sheet.highlightedColumns?.includes(index % sheet.columnCount);

    return html`<div role="gridcell"${attr('class', highlighted ? 'cal-cell--highlighted' : null)}></div>`;
  }

  const { selected, inRange, inPendingRange } = context.cellState(item);
  const tabStop = context.isTabStop(item);

  const classes = classMap({
    'cal-cell': true,
    'cal-cell--current': context.highlightCurrent && item.current,
    'cal-cell--disabled': item.disabled,
    'cal-cell--adjacent': item.adjacent,
    'cal-cell--highlighted': item.highlighted,
    'cal-cell--selected': selected,
    'cal-cell--in-selection-range': inRange,
    'cal-cell--in-pending-range': inPendingRange,
    ...joinedEdgeClasses(sheet.columnCount, index, filled),
  });

  return html`<div class="${classes}" role="gridcell" tabindex="${
    tabStop ? 0 : -1
  }" aria-label="${item.label}" aria-selected="${String(selected || inRange)}"${
    attr('aria-disabled', item.disabled ? 'true' : null)
  }${attr('aria-current', item.current ? 'date' : null)}${
    attr('data-focus', tabStop ? 'cell' : null)
  } data-sheet="${sheetIndex}" data-index="${index}"${
    attr('data-action', item.disabled ? null : 'item')
  }><div class="cal-cell-text">${
    // A month (or quarter) with its year small above it; the sheet's name is that year.
    item.type === 'month' ? html`<div class="cal-cell-year">${sheet.name}</div>` : null}${item.name}</div></div>`;
}

// The edges of a filled cell that touch another filled one, so their corners can be squared off and a run reads as one
// region. Named for the logical axes: the grid flips right to left, and the CSS uses logical corners to match.
function joinedEdgeClasses(columns: number, index: number, filled: readonly boolean[]): Record<string, boolean> {
  if (!filled[index]) {
    return {};
  }

  const column = index % columns;

  return {
    // Guarded by the column: the last cell of a row is next to the first of the next one only in the DOM.
    'cal-cell--joined-inline-start': column > 0 && !!filled[index - 1],
    'cal-cell--joined-inline-end': column < columns - 1 && !!filled[index + 1],
    'cal-cell--joined-block-start': !!filled[index - columns],
    'cal-cell--joined-block-end': !!filled[index + columns],
  };
}
