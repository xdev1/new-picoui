import type { DatePickerSelectionMode } from '../index.js';
import type { CalendarItem, CalendarTime } from './calendar.js';
import type { SelectionModeInfo } from './selection-modes.js';
import { SELECTION_MODES } from './selection-modes.js';
import { constant, twoDigits } from './utils.js';

export type { KeyPosition, ParsedValue };
export { formatTime, keyOf, parseTime, parseValue, positionOfKey };

// The keys of the calendar units: what `value` holds per unit, and the selection inside the picker.
const KEY_PATTERNS = constant({
  day: /^(\d{4})-(\d{2})-(\d{2})$/,
  week: /^(\d{4})-W(\d{2})$/,
  month: /^(\d{4})-(\d{2})$/,
  quarter: /^(\d{4})-Q([1-4])$/,
  year: /^(\d{4})$/,
});

const TIME_PATTERN = /^(\d{1,2}):(\d{2})$/;

// A value split into its parts. `keys`: the calendar keys, sorted, without duplicates (a range's two may be the same
// day); `times`: the times of a time or date-time mode, in the order of the value.
type ParsedValue = {
  keys: string[];
  times: CalendarTime[];
};

// The valid parts of a value in a selection mode; an invalid part is left out (a range keeps only a valid start).
function parseValue(mode: DatePickerSelectionMode, value: string): ParsedValue {
  const { kind, selectType, unit } = SELECTION_MODES[mode];
  const maxItems = selectType === 'single' ? 1 : selectType === 'range' ? 2 : Infinity;
  const items = value === '' ? [] : value.split(',').map((item) => item.trim());
  const keys: string[] = [];
  const times: CalendarTime[] = [];

  for (const item of items) {
    if (keys.length >= maxItems || times.length >= maxItems) {
      break;
    }

    if (kind === 'time') {
      const time = parseTime(item);

      if (time === null) {
        break;
      }

      times.push(time);
    } else {
      const [key = '', timeText] = kind === 'calendar+time' ? item.split('T') : [item];
      const time = timeText === undefined ? null : parseTime(timeText);

      if (unit === null || !isValidKey(unit, key) || (kind === 'calendar+time' && time === null)) {
        break;
      }

      keys.push(key);

      if (time !== null) {
        times.push(time);
      }
    }
  }

  // A range's two ends in order (a day before its time), the other modes' keys sorted and once.
  if (selectType === 'range' && keys.length === 2 && keys[0]! > keys[1]!) {
    keys.reverse();
    times.reverse();
  }

  return { keys: selectType === 'range' ? keys : [...new Set(keys)].sort(), times };
}

function isValidKey(unit: keyof typeof KEY_PATTERNS, key: string): boolean {
  const match = KEY_PATTERNS[unit].exec(key);

  if (match === null) {
    return false;
  }

  const year = Number(match[1]);
  const number = Number(match[2]);

  switch (unit) {
    case 'day': {
      const day = Number(match[3]);

      return number >= 1 && number <= 12 && day >= 1
        && day <= Temporal.PlainYearMonth.from({ year, month: number }).daysInMonth;
    }
    case 'week':
      return number >= 1 && number <= 53;
    case 'month':
      return number >= 1 && number <= 12;
    default:
      return true;
  }
}

function parseTime(text: string): CalendarTime | null {
  const match = TIME_PATTERN.exec(text.trim());

  if (match === null) {
    return null;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  return hours > 23 || minutes > 59 ? null : { hours, minutes };
}

function formatTime(time: CalendarTime): string {
  return `${twoDigits(time.hours)}:${twoDigits(time.minutes)}`;
}

// Where a key is in the calendar: its year, and the month that shows it (a week's: the month of its Thursday).
type KeyPosition = {
  year: number;
  month?: number;
};

// The key of an item in a unit: '2026-12-04', '2026-W49', '2026-12', '2026-Q4', '2026'. A day of a week mode is its
// week (its row's, see the calendar).
function keyOf(item: CalendarItem, unit: SelectionModeInfo['unit']): string {
  const year = String(item.year).padStart(4, '0');

  if (item.type === 'day') {
    return item.weekNumber === undefined
      ? `${year}-${twoDigits(item.month)}-${twoDigits(item.day)}`
      : `${String(item.weekYear).padStart(4, '0')}-W${twoDigits(item.weekNumber)}`;
  }

  if (item.type === 'month') {
    return unit === 'quarter' ? `${year}-Q${Math.floor((item.month - 1) / 3) + 1}` : `${year}-${twoDigits(item.month)}`;
  }

  return year;
}

// The position a key is shown at (the view's first sheet after `setValue`).
function positionOfKey(key: string): KeyPosition {
  const year = Number(key.slice(0, 4));
  const month = /^\d{4}-(\d{2})(?:-|$)/.exec(key)?.[1];
  const quarter = /^\d{4}-Q(\d)$/.exec(key)?.[1];
  const week = /^\d{4}-W(\d{2})$/.exec(key)?.[1];

  if (month !== undefined) {
    return { year, month: Number(month) };
  }

  if (quarter !== undefined) {
    return { year, month: (Number(quarter) - 1) * 3 + 1 };
  }

  // ISO week 1 holds January 4.
  return week === undefined
    ? { year }
    : { year, month: Temporal.PlainDate.from({ year, month: 1, day: 4 }).add({ weeks: Number(week) - 1 }).month };
}
