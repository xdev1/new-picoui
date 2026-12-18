import type { CalendarSystem, CalendarUnit } from '../calendar/calendar-system.js';
import { isAfter, isBefore, isSameDay } from '../calendar/dates.js';
import { constant } from '../utils.js';

export type { CalendarSheet, CellUnit, DayLimits, SheetCell, SheetColumn, SheetLayout };
export { buildSheet, columnCounts, isDisabled, lastDayOf, shownCells };

// The periods that are cells of a sheet: the days of a month, the months or quarters of a year, the years of a
// decade, the decades of a century.
type CellUnit = 'day' | 'month' | 'quarter' | 'year' | 'decade';

// The columns of a sheet, by its cells' unit.
const columnCounts = constant({ day: 7, month: 4, quarter: 2, year: 4, decade: 4 });

// The cells before a sheet's own that start its first row: a year before a decade, a decade before a century (so
// both have three full rows). A month has the days back to the start of its first week.
const leadingCellCounts = constant({ month: 0, quarter: 0, year: 1, decade: 1 });

// The cells of a month's sheet with six weeks.
const SIX_WEEKS_OF_DAYS = 42;

// Which days can be chosen at all.
type DayLimits = Readonly<{
  min: Temporal.PlainDate;
  max: Temporal.PlainDate;
  disableWeekends: boolean;
}>;

// A cell of a sheet: a period of the sheet's cell unit.
type SheetCell = Readonly<{
  // The period's first day.
  date: Temporal.PlainDate;
  text: string;
  // Its full name, for assistive tech.
  label: string;
  // Not of the sheet's own period: a day of the month before or after it.
  outside: boolean;
  disabled: boolean;
  // Today is in it.
  today: boolean;
  // A day of the weekend, to be highlighted.
  weekend: boolean;
}>;

// A column of a month's sheet: a day of the week.
type SheetColumn = Readonly<{
  text: string;
  label: string;
  weekend: boolean;
}>;

// What a sheet shows: a period (a month, a year, a decade, a century) as a grid of smaller ones.
type CalendarSheet = Readonly<{
  // The first day of the sheet's period.
  start: Temporal.PlainDate;
  title: string;
  cellUnit: CellUnit;
  columnCount: number;
  // The days of the week; none unless the cells are days.
  columns: readonly SheetColumn[];
  // The numbers of the weeks, a row each; none unless they are shown.
  rowHeaders: readonly string[];
  // Row by row. `null`: an empty place, where a cell outside the sheet's period is not shown.
  cells: readonly (SheetCell | null)[];
  // Whether the sheets before and after it have a day that can be chosen.
  hasPrevious: boolean;
  hasNext: boolean;
}>;

// How a sheet is built.
type SheetLayout = Readonly<{
  sheetUnit: CalendarUnit;
  cellUnit: CellUnit;
  // Six rows of days, whatever the month.
  sixWeeks: boolean;
  // Whether the cells before and after the sheet's own period are shown (else their places are empty).
  showOutsideBefore: boolean;
  showOutsideAfter: boolean;
  showWeekNumbers: boolean;
  highlightWeekends: boolean;
  limits: DayLimits;
}>;

// The sheet of the period of `layout.sheetUnit` that starts at `start`. The same for every view and every calendar
// system: the calendar says where periods start, and names them.
function buildSheet(calendar: CalendarSystem, start: Temporal.PlainDate, layout: SheetLayout): CalendarSheet {
  const { sheetUnit, cellUnit, limits } = layout;
  const columnCount = columnCounts[cellUnit];
  const end = calendar.add(sheetUnit, start, 1);
  const dates = cellDates(calendar, start, end, layout);
  const today = calendar.startOf(cellUnit, calendar.today());
  const daysAreCells = cellUnit === 'day';

  const cells = dates.map((date): SheetCell | null => {
    const before = isBefore(date, start);
    const after = !isBefore(date, end);

    if ((before && !layout.showOutsideBefore) || (after && !layout.showOutsideAfter)) {
      return null;
    }

    return {
      date,
      text: calendar.name(cellUnit, date, 'short'),
      label: calendar.name(cellUnit, date, 'long'),
      outside: before || after,
      disabled: isDisabled(calendar, cellUnit, date, limits),
      today: isSameDay(date, today),
      weekend: daysAreCells && layout.highlightWeekends && calendar.isWeekend(date),
    };
  });

  // The first row's days are the days of the week, in the locale's order.
  const columns = !daysAreCells ? [] : dates.slice(0, columnCount).map((date) => ({
    text: calendar.weekdayName(date, 'short'),
    label: calendar.weekdayName(date, 'long'),
    weekend: layout.highlightWeekends && calendar.isWeekend(date),
  }));

  const rowHeaders = !(daysAreCells && layout.showWeekNumbers)
    ? []
    : dates
      .filter((_, index) => index % columnCount === 0)
      .map((rowStart) => calendar.name('week', calendar.startOf('week', rowStart), 'short'));

  return {
    start,
    title: calendar.name(sheetUnit, start, 'long'),
    cellUnit,
    columnCount,
    columns,
    rowHeaders,
    cells,
    hasPrevious: isAfter(start, limits.min),
    hasNext: !isAfter(end, limits.max),
  };
}

// The first days of a sheet's cells: those of its own period (from `start` to before `end`), with the ones before
// them that start the first row, and after them as many as fill the last row (of the sixth week, with `sixWeeks`).
function cellDates(
  calendar: CalendarSystem,
  start: Temporal.PlainDate,
  end: Temporal.PlainDate,
  { cellUnit, sixWeeks }: SheetLayout,
): Temporal.PlainDate[] {
  const columnCount = columnCounts[cellUnit];
  const leadingCount = cellUnit === 'day' ? calendar.weekdayIndex(start) : leadingCellCounts[cellUnit];
  const leastCount = cellUnit === 'day' && sixWeeks ? SIX_WEEKS_OF_DAYS : 0;
  const dates: Temporal.PlainDate[] = [];

  for (let index = -leadingCount;; index++) {
    const date = calendar.add(cellUnit, start, index);
    const rowIsFull = dates.length % columnCount === 0;

    if (!isBefore(date, end) && rowIsFull && dates.length >= leastCount) {
      return dates;
    }

    dates.push(date);
  }
}

// The last day of the period of `unit` that starts at `start`.
function lastDayOf(calendar: CalendarSystem, unit: CalendarUnit, start: Temporal.PlainDate): Temporal.PlainDate {
  return calendar.add(unit, start, 1).subtract({ days: 1 });
}

// Whether a period cannot be chosen or entered: none of its days is from the min. to the max. day; a day also when
// it is on a disabled weekend.
function isDisabled(
  calendar: CalendarSystem,
  unit: CalendarUnit,
  start: Temporal.PlainDate,
  { min, max, disableWeekends }: DayLimits,
): boolean {
  return isBefore(lastDayOf(calendar, unit, start), min)
    || isAfter(start, max)
    || (unit === 'day' && disableWeekends && calendar.isWeekend(start));
}

// The cells of all sheets, in order, without the empty places.
function shownCells(sheets: readonly CalendarSheet[]): SheetCell[] {
  return sheets.flatMap((sheet) => sheet.cells).filter((cell) => cell !== null);
}
