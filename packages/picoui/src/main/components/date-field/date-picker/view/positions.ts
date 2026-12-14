import type { CalendarItem, CalendarSheet } from '../core/calendar.js';
import { twoDigits } from '../core/utils.js';

export type { Position };
export { itemsOf, positionId, shiftItem, shiftSheet };

// An item of a sheet, also one not shown: where the keyboard goes. The month from 1, like Temporal's.
type Position = {
  type: CalendarItem['type'];
  year: number;
  month?: number;
  day?: number;
};

// The items of all sheets, in order.
function itemsOf(sheets: readonly CalendarSheet[]): CalendarItem[] {
  return sheets.flatMap((sheet): readonly CalendarItem[] => sheet.items);
}

// An item's identity across sheets, ordered like the items: `day:2026:02:15`.
function positionId({ type, year, month, day }: Position): string {
  return [type, String(year).padStart(4, '0'), twoDigits(month ?? 0), twoDigits(day ?? 0)].join(':');
}

// The item `units` items away (a day, a month or a quarter, a year, a decade).
function shiftItem(item: Position, units: number, quarters: boolean): Position {
  if (item.type === 'day') {
    return toDayPosition(toPlainDate(item).add({ days: units }));
  }

  if (item.type === 'month') {
    const { year, month } = Temporal.PlainYearMonth.from({ year: item.year, month: item.month ?? 1 }).add({
      months: units * (quarters ? 3 : 1),
    });

    return { type: 'month', year, month };
  }

  return { type: item.type, year: item.year + units * (item.type === 'decade' ? 10 : 1) };
}

// The same item a sheet away: a day a month (with `year` a year) away, its day kept within the month (Temporal's
// `add`: March 31 to April 30); a month a year, a year a decade, a decade a century.
function shiftSheet(item: Position, direction: 1 | -1, year: boolean): Position {
  if (item.type === 'day') {
    return toDayPosition(toPlainDate(item).add({ months: direction * (year ? 12 : 1) }));
  }

  return item.type === 'month'
    ? { type: 'month', year: item.year + direction, month: item.month ?? 1 }
    : { type: item.type, year: item.year + direction * (item.type === 'decade' ? 100 : 10) };
}

function toDayPosition(date: Temporal.PlainDate): Position {
  return { type: 'day', year: date.year, month: date.month, day: date.day };
}

function toPlainDate({ year, month, day }: Position): Temporal.PlainDate {
  return Temporal.PlainDate.from({ year, month: month ?? 1, day: day ?? 1 });
}
