import type { DatePickerSelectionMode } from '../api/date-picker.js';
import type { CalendarSystem, SelectableUnit } from '../calendar/calendar-system.js';
import { isSameDay } from '../calendar/dates.js';
import type { PickerSelection } from './picker-selection.js';
import { emptySelection } from './picker-selection.js';
import { selectionModes } from './selection-modes.js';

export { formatValue, parseValue };

// The value's text: the chosen periods, comma-separated, each as its calendar writes it (`2026-12-04`, `2026-W49`),
// with its time after a `T` in a mode with times (`2026-12-04T14:30`); in a time mode only the times (`14:30`).

const TIME_PATTERN = /^(\d{1,2}):(\d{2})$/;

// A period of the value's text, with its time in a mode with times.
type ValueEntry = Readonly<{
  period: Temporal.PlainDate;
  time: Temporal.PlainTime | null;
}>;

function formatValue(selection: PickerSelection, mode: DatePickerSelectionMode, calendar: CalendarSystem): string {
  const { unit, count, withTime } = selectionModes[mode];
  const [firstTime, secondTime] = selection.times;

  // A time mode always has a value: midnight before a choice.
  if (unit === null) {
    return (count === 'range' ? [firstTime, secondTime] : [firstTime]).map(formatTime).join(',');
  }

  return selection.periods
    .map((period, index) => {
      const text = calendar.toValue(unit, period);

      return withTime ? `${text}T${formatTime(index === 0 ? firstTime : secondTime)}` : text;
    })
    .join(',');
}

// The selection a text names in a selection mode. What does not fit the mode is left out, with all after it: a range
// keeps a valid start.
function parseValue(text: string, mode: DatePickerSelectionMode, calendar: CalendarSystem): PickerSelection {
  const { unit, count, withTime } = selectionModes[mode];
  const limit = count === 'single' ? 1 : count === 'range' ? 2 : Number.POSITIVE_INFINITY;
  const items = text.split(',').map((item) => item.trim());
  const [midnight] = emptySelection.times;

  if (unit === null) {
    const times = validItems(items, limit, parseTime);

    return { periods: [], times: [times[0] ?? midnight, times[1] ?? midnight] };
  }

  // In order: a range's ends (each with its time), a multi mode's periods, each once.
  const entries = validItems(items, limit, (item) => parseEntry(item, unit, withTime, calendar))
    .toSorted((one, other) => Temporal.PlainDate.compare(one.period, other.period));

  const periods = entries.map((entry) => entry.period);

  return {
    periods: count === 'multi' ? withoutRepeats(periods) : periods,
    times: [entries[0]?.time ?? midnight, entries[1]?.time ?? midnight],
  };
}

// The items that are valid, from the first one up to the first invalid one, `limit` at most.
function validItems<T>(items: readonly string[], limit: number, parse: (item: string) => T | null): T[] {
  const valid: T[] = [];

  for (const item of items) {
    const parsed = valid.length < limit ? parse(item) : null;

    if (parsed === null) {
      break;
    }

    valid.push(parsed);
  }

  return valid;
}

function parseEntry(
  item: string,
  unit: SelectableUnit,
  withTime: boolean,
  calendar: CalendarSystem,
): ValueEntry | null {
  if (!withTime) {
    const period = calendar.fromValue(unit, item);

    return period === null ? null : { period, time: null };
  }

  const [periodText = '', timeText = '', ...rest] = item.split('T');
  const period = calendar.fromValue(unit, periodText);
  const time = parseTime(timeText);

  return period === null || time === null || rest.length > 0 ? null : { period, time };
}

function parseTime(text: string): Temporal.PlainTime | null {
  const match = TIME_PATTERN.exec(text);

  if (match === null) {
    return null;
  }

  try {
    return Temporal.PlainTime.from({ hour: Number(match[1]), minute: Number(match[2]) }, { overflow: 'reject' });
  } catch {
    // No such time (`24:00`, `12:60`): Temporal threw a `RangeError`.
    return null;
  }
}

// `14:30`.
function formatTime(time: Temporal.PlainTime): string {
  return time.toString({ smallestUnit: 'minute' });
}

// Sorted periods, each once.
function withoutRepeats(periods: readonly Temporal.PlainDate[]): Temporal.PlainDate[] {
  return periods.filter((period, index) => {
    const before = periods[index - 1];

    return before === undefined || !isSameDay(period, before);
  });
}
