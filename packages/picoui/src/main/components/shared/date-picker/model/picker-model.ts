import type { DatePickerProperties } from '../api/date-picker.js';
import type { CalendarSystem, CalendarUnit, SelectableUnit } from '../calendar/calendar-system.js';
import { earliest, isAfter, isBefore, isSameDay, latest } from '../calendar/dates.js';
import { constant } from '../utils.js';
import type { PickerSelection, TimeSlot } from './picker-selection.js';
import { emptySelection, isChosen, togglePeriod, withTime } from './picker-selection.js';
import type { SelectionModeInfo } from './selection-modes.js';
import { selectionModes } from './selection-modes.js';
import type { CalendarSheet, CellUnit, DayLimits } from './sheets.js';
import { buildSheet, columnCounts, isDisabled, lastDayOf, shownCells } from './sheets.js';
import { formatValue, parseValue } from './value-text.js';

export type { CellState, KeyModifiers, SheetView };
export { PickerModel };

// The views of the calendar, from the closest one up.
type SheetView = 'month' | 'year' | 'decade' | 'century';

const viewOrder: readonly SheetView[] = constant(['month', 'year', 'decade', 'century']);

// What a view shows: the periods of one unit (the cells) of a period of a larger one (the sheet). The year view has
// quarters as its cells in a quarter mode.
const views = constant(
  {
    month: { sheetUnit: 'month', cellUnit: 'day' },
    year: { sheetUnit: 'year', cellUnit: 'month' },
    decade: { sheetUnit: 'decade', cellUnit: 'year' },
    century: { sheetUnit: 'century', cellUnit: 'decade' },
  } as const satisfies Record<SheetView, { sheetUnit: CalendarUnit; cellUnit: CellUnit }>,
);

// The view in which the periods of a unit are chosen. In a view above it, a click on a cell leads down a view.
const homeViews = constant(
  {
    day: 'month',
    week: 'month',
    month: 'year',
    quarter: 'year',
    year: 'decade',
  } as const satisfies Record<SelectableUnit, SheetView>,
);

// How a cell is filled. `chosen`: its period is chosen (an end of a range); `inRange`: it is in the range;
// `inProposedRange`: in the one the pointer proposes, from the range's start to the cell under it.
type CellState = Readonly<{
  chosen: boolean;
  inRange: boolean;
  inProposedRange: boolean;
}>;

const unfilled: CellState = constant({ chosen: false, inRange: false, inProposedRange: false });

type KeyModifiers = Readonly<{
  shiftKey: boolean;
  // The sheet runs from right to left: the arrows left and right swap.
  rightToLeft: boolean;
}>;

// The picker's state, and what the user and the app do with it. No DOM: the view shows it and tells it of the user's
// actions; who changes it renders again.
class PickerModel {
  readonly #calendar: CalendarSystem;
  #properties: DatePickerProperties;
  // The sheets that fit side by side; all of `maxSheetCount` until measured.
  #fittingSheetCount = Number.POSITIVE_INFINITY;
  // The view shown; `null` in a time mode, which has no sheets.
  #view: SheetView | null;
  // A day of the first sheet shown.
  #position: Temporal.PlainDate;
  #selection: PickerSelection = emptySelection;
  // The value's text as the app set it or the user last changed it: a new selection mode reads it again.
  #valueText = '';
  // The cell the keyboard is on (its period's first day): the grid's tab stop.
  #activeDate: Temporal.PlainDate | null = null;
  // The period under the pointer while a range waits for its end: the range to there is shown as proposed.
  #proposedEnd: Temporal.PlainDate | null = null;

  constructor(calendar: CalendarSystem, properties: DatePickerProperties, value: string) {
    this.#calendar = calendar;
    this.#properties = properties;
    this.#position = calendar.today();
    this.#view = this.#homeView;
    this.setValue(value);
  }

  // --- What is shown

  get properties(): DatePickerProperties {
    return this.#properties;
  }

  get mode(): SelectionModeInfo {
    return selectionModes[this.#properties.selectionMode];
  }

  get view(): SheetView | null {
    return this.#view;
  }

  // The view the sheets' titles lead to; `null` from the highest one.
  get parentView(): SheetView | null {
    const parent = this.#view === null ? undefined : viewOrder[viewOrder.indexOf(this.#view) + 1];

    return parent === undefined || (parent === 'century' && !this.#properties.enableCenturyView) ? null : parent;
  }

  get selection(): PickerSelection {
    return this.#selection;
  }

  get value(): string {
    return formatValue(this.#selection, this.#properties.selectionMode, this.#calendar);
  }

  // As many as fit, the most the app allows, one at least.
  get sheetCount(): number {
    return Math.max(1, Math.min(this.#properties.maxSheetCount, this.#fittingSheetCount));
  }

  // The sheets side by side: consecutive periods, the first the one of the position.
  sheets(): CalendarSheet[] {
    const view = this.#view;

    if (view === null) {
      return [];
    }

    const { sheetUnit } = views[view];
    const { calendarSize, showWeekNumbers, highlightWeekends } = this.#properties;
    const first = this.#calendar.startOf(sheetUnit, this.#position);
    const count = this.sheetCount;
    const showOutside = calendarSize !== 'minimal';

    return Array.from(
      { length: count },
      (_, index) =>
        buildSheet(this.#calendar, this.#calendar.add(sheetUnit, first, index), {
          sheetUnit,
          cellUnit: this.#cellUnit(view),
          sixWeeks: calendarSize === 'maximal',
          // Between two sheets, the neighbour shows these cells: no day twice.
          showOutsideBefore: showOutside && index === 0,
          showOutsideAfter: showOutside && index === count - 1,
          showWeekNumbers,
          highlightWeekends,
          limits: this.#limits,
        }),
    );
  }

  // The one cell of the sheets in the tab order (its date), never a disabled one unless every cell is: the cell the
  // keyboard is on, else the first chosen one, else the one of the sheet the user came up from (the month in the
  // year view), else today's, else the first enabled one.
  tabStop(sheets: readonly CalendarSheet[]): Temporal.PlainDate | null {
    const view = this.#view;
    const cells = shownCells(sheets);
    const enabled = cells.filter((cell) => !cell.disabled);
    const active = this.#activeDate;
    const cameFrom = view === null || view === 'month'
      ? null
      : this.#calendar.startOf(this.#cellUnit(view), this.#position);

    const cell = enabled.find((each) => active !== null && isSameDay(each.date, active))
      ?? enabled.find((each) => this.cellState(each.date).chosen)
      ?? enabled.find((each) => cameFrom !== null && isSameDay(each.date, cameFrom))
      ?? enabled.find((each) => each.today)
      ?? enabled[0]
      ?? cells[0];

    return cell?.date ?? null;
  }

  // How the cell at `date` is filled. Only in the view in which the mode's periods are chosen: a day of a week mode
  // is filled as its week is.
  cellState(date: Temporal.PlainDate): CellState {
    const { unit, count } = this.mode;

    if (unit === null || this.#view !== this.#homeView) {
      return unfilled;
    }

    const period = this.#calendar.startOf(unit, date);
    const [start, end] = this.#selection.periods;
    const proposedEnd = this.#proposedEnd;
    const isRange = count === 'range' && start !== undefined;

    return {
      chosen: isChosen(this.#selection, period),
      inRange: isRange && isFromTo(period, start, end ?? start),
      inProposedRange: isRange
        && proposedEnd !== null
        && isFromTo(period, earliest(start, proposedEnd), latest(start, proposedEnd)),
    };
  }

  // --- What the app does

  setProperties(properties: DatePickerProperties): void {
    const modeChanged = properties.selectionMode !== this.#properties.selectionMode;

    this.#properties = properties;

    if (modeChanged) {
      this.#showView(this.#homeView);
      this.setValue(this.#valueText);
    }
  }

  // What does not fit the selection mode is left out. The sheets show the first chosen period.
  setValue(text: string): void {
    this.#valueText = text;
    this.#selection = parseValue(text, this.#properties.selectionMode, this.#calendar);
    this.#proposedEnd = null;

    const [first] = this.#selection.periods;

    if (first !== undefined) {
      // A week counts to the month of its Thursday, as its number does.
      this.#position = this.mode.unit === 'week' ? this.#calendar.add('day', first, 3) : first;
    }
  }

  // Back to today's sheet, in the view in which the mode's periods are chosen.
  resetView(): void {
    this.#position = this.#calendar.today();
    this.#showView(this.#homeView);
  }

  // The sheets that fit side by side, as measured. `true` when that changes what is shown.
  fitSheets(count: number): boolean {
    const before = this.sheetCount;

    this.#fittingSheetCount = count;

    return this.sheetCount !== before;
  }

  // --- What the user does

  showPrevious(): void {
    if (this.sheets()[0]?.hasPrevious) {
      this.#turnSheets(-1);
    }
  }

  // By one sheet, also when several are shown; the last one says whether there is one more.
  showNext(): void {
    if (this.sheets().at(-1)?.hasNext) {
      this.#turnSheets(1);
    }
  }

  // Up a view, from the sheet whose title was clicked: its period is in the first sheet then.
  showParentView(sheetIndex: number): void {
    const parent = this.parentView;
    const sheet = this.sheets()[sheetIndex];

    if (parent !== null && sheet !== undefined) {
      this.#position = sheet.start;
      this.#showView(parent);
    }
  }

  // A click on the cell at `date` (or Enter, Space): in the view of the mode's periods it chooses; in a view above,
  // it leads down a view, into the cell's period.
  chooseCell(date: Temporal.PlainDate): void {
    const { unit, count } = this.mode;
    const view = this.#view;

    if (unit === null || view === null || isDisabled(this.#calendar, this.#cellUnit(view), date, this.#limits)) {
      return;
    }

    if (view === this.#homeView) {
      this.#changeSelection(togglePeriod(this.#selection, count, this.#calendar.startOf(unit, date)));
    } else {
      this.#position = date;
      this.#showView(viewOrder[viewOrder.indexOf(view) - 1] ?? view);
    }
  }

  setTime(slot: TimeSlot, time: Temporal.PlainTime): void {
    this.#changeSelection(withTime(this.#selection, slot, time));
  }

  // The cell at `date` took the focus: the keyboard is on it.
  activate(date: Temporal.PlainDate): void {
    this.#activeDate = date;
  }

  // The pointer is over the cell at `date` (`null`: over none). While a range waits for its end, the range to there
  // is proposed. `true` when that changes what is shown.
  proposeRangeEnd(date: Temporal.PlainDate | null): boolean {
    const before = this.#proposedEnd;

    this.#proposedEnd = date === null ? null : this.#rangeEndAt(date);

    return this.#proposedEnd === null ? before !== null : before === null || !isSameDay(before, this.#proposedEnd);
  }

  // A key on the cell at `from`, as in WAI-ARIA's date picker: the arrows go by one cell, Home and End to the ends
  // of the row, Page Up and Page Down by a sheet (with Shift by a year, in the month view). Never to a disabled
  // cell: an arrow skips them, a page goes back from one (to the max. day, to the Friday before a disabled weekend).
  // Off the sheets, they follow. `false`: not a key of the grid.
  pressKey(from: Temporal.PlainDate, key: string, { shiftKey, rightToLeft }: KeyModifiers): boolean {
    const view = this.#view;

    if (view === null) {
      return false;
    }

    const calendar = this.#calendar;
    const cellUnit = this.#cellUnit(view);
    const columnCount = columnCounts[cellUnit];
    const forward = rightToLeft ? -1 : 1;
    const pageUnit = shiftKey && view === 'month' ? 'year' : views[view].sheetUnit;

    const step = (cells: number) => this.#firstEnabled(cellUnit, calendar.add(cellUnit, from, cells), cells);
    const page = (pages: 1 | -1) => this.#firstEnabled(cellUnit, calendar.add(pageUnit, from, pages), -pages);

    switch (key) {
      case 'ArrowLeft':
        return this.#moveTo(step(-forward), view);
      case 'ArrowRight':
        return this.#moveTo(step(forward), view);
      case 'ArrowUp':
        return this.#moveTo(step(-columnCount), view);
      case 'ArrowDown':
        return this.#moveTo(step(columnCount), view);
      case 'Home':
        return this.#moveTo(this.#enabledInRowOf(from).at(0) ?? null, view);
      case 'End':
        return this.#moveTo(this.#enabledInRowOf(from).at(-1) ?? null, view);
      case 'PageUp':
        return this.#moveTo(page(-1), view);
      case 'PageDown':
        return this.#moveTo(page(1), view);
      default:
        return false;
    }
  }

  // --- Inside

  get #homeView(): SheetView | null {
    const { unit } = this.mode;

    return unit === null ? null : homeViews[unit];
  }

  // The days that can be chosen at all: the app's limits, within the days the calendar has.
  get #limits(): DayLimits {
    const { minDate, maxDate, disableWeekends } = this.#properties;
    const { firstDay, lastDay } = this.#calendar;

    return {
      min: minDate === null ? firstDay : latest(minDate, firstDay),
      max: maxDate === null ? lastDay : earliest(maxDate, lastDay),
      disableWeekends,
    };
  }

  #cellUnit(view: SheetView): CellUnit {
    return view === 'year' && this.mode.unit === 'quarter' ? 'quarter' : views[view].cellUnit;
  }

  #showView(view: SheetView | null): void {
    this.#view = view;
    // The keyboard's cell and the pointer's were of the view before.
    this.#activeDate = null;
    this.#proposedEnd = null;
  }

  #turnSheets(count: number): void {
    if (this.#view !== null) {
      const { sheetUnit } = views[this.#view];

      this.#position = this.#calendar.add(sheetUnit, this.#calendar.startOf(sheetUnit, this.#position), count);
    }
  }

  // A change by the user.
  #changeSelection(selection: PickerSelection): void {
    this.#selection = selection;
    this.#proposedEnd = null;
    this.#valueText = this.value;
  }

  // The period a range would end in with a click on the cell at `date`; `null` when no range waits for its end, or
  // the cell cannot be chosen.
  #rangeEndAt(date: Temporal.PlainDate): Temporal.PlainDate | null {
    const { unit, count } = this.mode;
    const view = this.#view;
    const waitsForEnd = count === 'range' && this.#selection.periods.length === 1;

    if (unit === null || view === null || view !== this.#homeView || !waitsForEnd) {
      return null;
    }

    return isDisabled(this.#calendar, this.#cellUnit(view), date, this.#limits)
      ? null
      : this.#calendar.startOf(unit, date);
  }

  // The keyboard goes to the cell at `target`; the sheets follow if they do not show it, by as few sheets as needed:
  // it is on the first sheet then (going back) or on the last (going on). `null`: no cell to go to, the key is used up
  // all the same.
  #moveTo(target: Temporal.PlainDate | null, view: SheetView): true {
    if (target === null) {
      return true;
    }

    const sheets = this.sheets();
    const [firstSheet] = sheets;
    const { sheetUnit } = views[view];

    this.#activeDate = target;

    if (firstSheet !== undefined && !shownCells(sheets).some((cell) => isSameDay(cell.date, target))) {
      const sheetOfTarget = this.#calendar.startOf(sheetUnit, target);

      this.#position = isBefore(target, firstSheet.start)
        ? sheetOfTarget
        : this.#calendar.add(sheetUnit, sheetOfTarget, 1 - sheets.length);
    }

    return true;
  }

  // The first enabled cell from `start` on, `step` cells at a time; `null` when the min. or the max. day comes first.
  #firstEnabled(cellUnit: CellUnit, start: Temporal.PlainDate, step: number): Temporal.PlainDate | null {
    const calendar = this.#calendar;
    const limits = this.#limits;

    const isPastLimit = (date: Temporal.PlainDate) =>
      step > 0 ? isAfter(date, limits.max) : isBefore(lastDayOf(calendar, cellUnit, date), limits.min);

    for (let date = start; !isPastLimit(date); date = calendar.add(cellUnit, date, step)) {
      if (!isDisabled(calendar, cellUnit, date, limits)) {
        return date;
      }
    }

    return null;
  }

  // The dates of the enabled cells in the row of the cell at `date`.
  #enabledInRowOf(date: Temporal.PlainDate): Temporal.PlainDate[] {
    for (const { cells, columnCount } of this.sheets()) {
      const index = cells.findIndex((cell) => cell !== null && isSameDay(cell.date, date));

      if (index >= 0) {
        const rowStart = index - (index % columnCount);

        return cells
          .slice(rowStart, rowStart + columnCount)
          .filter((cell) => cell !== null)
          .filter((cell) => !cell.disabled)
          .map((cell) => cell.date);
      }
    }

    return [];
  }
}

// Whether a period is from `first` to `last`, both included.
function isFromTo(period: Temporal.PlainDate, first: Temporal.PlainDate, last: Temporal.PlainDate): boolean {
  return !isBefore(period, first) && !isAfter(period, last);
}
