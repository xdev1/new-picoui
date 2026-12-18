import { isSameDay } from '../calendar/dates.js';
import { constant } from '../utils.js';
import type { SelectionCount } from './selection-modes.js';

export type { PickerSelection, TimeSlot };
export { emptySelection, isChosen, sortedPeriods, togglePeriod, withTime };

// Which time of the selection: the first period's, or the one of a range's end.
type TimeSlot = 0 | 1;

// What is chosen. Never changed: a choice gives a new one.
type PickerSelection = Readonly<{
  // The chosen periods, each by its first day, in order. A single mode has one at most. A range has its start, then
  // its end: one period while it waits for its end, the same period twice when it starts and ends in it.
  periods: readonly Temporal.PlainDate[];
  // The times of day, by their slot; midnight until chosen. A mode without times leaves them alone.
  times: readonly [Temporal.PlainTime, Temporal.PlainTime];
}>;

const midnight = new Temporal.PlainTime();

const emptySelection: PickerSelection = constant({ periods: [], times: [midnight, midnight] });

function isChosen(selection: PickerSelection, period: Temporal.PlainDate): boolean {
  return selection.periods.some((each) => isSameDay(each, period));
}

// The selection after a click on a period: a single mode chooses it (or clears it, if it is chosen), a multi mode
// adds or removes it, a range mode takes its start, then its end.
function togglePeriod(
  selection: PickerSelection,
  count: SelectionCount,
  period: Temporal.PlainDate,
): PickerSelection {
  const { periods } = selection;
  const others = periods.filter((each) => !isSameDay(each, period));
  const chosen = others.length < periods.length;

  switch (count) {
    case 'single':
      return { ...selection, periods: chosen ? [] : [period] };
    case 'multi':
      return { ...selection, periods: chosen ? others : sortedPeriods([...periods, period]) };
    case 'range':
      return { ...selection, periods: nextRange(periods, period) };
  }
}

// A range takes two clicks: its start, then its end (on the start itself: a range of one period). A click on a
// finished range starts a new one there; on a finished range of one period, a click on that period clears it.
function nextRange(ends: readonly Temporal.PlainDate[], period: Temporal.PlainDate): Temporal.PlainDate[] {
  const [start, end] = ends;

  if (start === undefined) {
    return [period];
  }

  if (end === undefined) {
    return sortedPeriods([start, period]);
  }

  return isSameDay(start, end) && isSameDay(start, period) ? [] : [period];
}

function withTime(selection: PickerSelection, slot: TimeSlot, time: Temporal.PlainTime): PickerSelection {
  const [first, second] = selection.times;

  return { ...selection, times: slot === 0 ? [time, second] : [first, time] };
}

function sortedPeriods(periods: readonly Temporal.PlainDate[]): Temporal.PlainDate[] {
  return periods.toSorted(Temporal.PlainDate.compare);
}
