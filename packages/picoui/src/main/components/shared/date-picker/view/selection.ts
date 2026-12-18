import type { CalendarTime } from '../core/calendar.js';
import type { TimeSlot } from '../core/selection-modes.js';
import { SELECTION_MODES } from '../core/selection-modes.js';
import { formatTime, parseValue } from '../core/value.js';
import type { DatePickerSelectionMode } from '../index.js';

export type { KeyRange, SelectionRanges };
export { isInRange, Selection };

// The first and the last key of a range, in order.
type KeyRange = Readonly<{
  start: string;
  end: string;
}>;

// `selected`: the range of a range mode (from its start alone, before the end); `pending`: the one the pointer
// proposes, with one end chosen and the pointer over another item.
type SelectionRanges = Readonly<{
  selected: KeyRange | null;
  pending: KeyRange | null;
}>;

const MIDNIGHT: CalendarTime = { hours: 0, minutes: 0 };

// What is chosen in a selection mode: the calendar keys ('2026-03-15', '2026-W12', …, see `keyOf`) and the times, the
// parts of the value's text (`getValue`, `setValue`). No DOM. The keys sort like their dates, so ranges compare them
// as strings.
class Selection {
  #mode: DatePickerSelectionMode;
  readonly #keys = new Set<string>();
  // Whether a range has both ends. Not derivable from the keys: a one-day range is a single key, so {A} means "start
  // chosen, waiting for the end" before the second click and "the range A..A" after it.
  #rangeComplete = false;
  #times: Record<TimeSlot, CalendarTime> = { time1: MIDNIGHT, time2: MIDNIGHT };

  constructor(mode: DatePickerSelectionMode) {
    this.#mode = mode;
  }

  get mode(): DatePickerSelectionMode {
    return this.#mode;
  }

  // A new mode starts empty; `true` when it changed.
  setMode(mode: DatePickerSelectionMode): boolean {
    if (mode === this.#mode) {
      return false;
    }

    this.#mode = mode;
    this.#keys.clear();
    this.#rangeComplete = false;
    this.#times = { time1: MIDNIGHT, time2: MIDNIGHT };

    return true;
  }

  has(key: string): boolean {
    return this.#keys.has(key);
  }

  // The keys in the value's order (sorted).
  get keys(): string[] {
    return [...this.#keys].sort();
  }

  getTime(slot: TimeSlot): CalendarTime {
    return this.#times[slot];
  }

  setTime(slot: TimeSlot, time: CalendarTime): void {
    this.#times[slot] = time;
  }

  // The key a time belongs to: the first key, a range's last once it is complete; `undefined` before.
  keyOfTime(slot: TimeSlot): string | undefined {
    return slot === 'time1' ? this.keys[0] : this.#rangeComplete ? this.keys.at(-1) : undefined;
  }

  getValue(): string {
    const { kind, selectType } = SELECTION_MODES[this.#mode];
    const keys = this.keys;
    const { time1, time2 } = this.#times;

    if (kind === 'time') {
      return selectType === 'single' ? formatTime(time1) : `${formatTime(time1)},${formatTime(time2)}`;
    }

    if (keys.length === 0) {
      return '';
    }

    if (kind === 'calendar+time') {
      const start = `${keys[0]}T${formatTime(time1)}`;

      return this.#rangeComplete ? `${start},${keys.at(-1)}T${formatTime(time2)}` : start;
    }

    // A complete one-day range reports both ends ("A,A"), unlike a start still waiting for its end.
    return this.#rangeComplete && keys.length === 1 ? `${keys[0]},${keys[0]}` : keys.join(',');
  }

  // What does not fit the mode is left out (`parseValue`).
  setValue(value: string): void {
    const { kind, selectType } = SELECTION_MODES[this.#mode];
    const { keys, times } = parseValue(this.#mode, value);

    this.#keys.clear();

    for (const key of keys) {
      this.#keys.add(key);
    }

    if (kind !== 'calendar') {
      this.#times = { time1: times[0] ?? MIDNIGHT, time2: times[1] ?? MIDNIGHT };
    }

    this.#rangeComplete = selectType === 'range' && keys.length === 2;
  }

  // A click on an item: a single mode selects it (or clears it), a multi mode toggles it, a range mode takes its start,
  // then its end.
  toggle(key: string): void {
    const { selectType } = SELECTION_MODES[this.#mode];
    const selected = this.#keys.has(key);

    if (selectType === 'single') {
      this.#keys.clear();

      if (!selected) {
        this.#keys.add(key);
      }
    } else if (selectType === 'multi') {
      if (selected) {
        this.#keys.delete(key);
      } else {
        this.#keys.add(key);
      }
    } else if (this.#rangeComplete) {
      // A finished range: a click on the day of a one-day range clears it, any other click starts a new range there.
      const clearsOneDayRange = selected && this.#keys.size === 1;

      this.#keys.clear();
      this.#rangeComplete = false;

      if (!clearsOneDayRange) {
        this.#keys.add(key);
      }
    } else {
      // The second click closes the range, also on the start itself: a one-day range.
      this.#rangeComplete = this.#keys.size > 0;
      this.#keys.add(key);
    }
  }

  ranges(hoveredKey: string | null): SelectionRanges {
    const [start, end = start] = this.keys;

    if (SELECTION_MODES[this.#mode].selectType !== 'range' || start === undefined || end === undefined) {
      return { selected: null, pending: null };
    }

    const pending = this.#rangeComplete || hoveredKey === null
      ? null
      : hoveredKey < start
      ? { start: hoveredKey, end: start }
      : { start, end: hoveredKey };

    return { selected: { start, end }, pending };
  }
}

function isInRange(key: string, range: KeyRange | null): boolean {
  return range !== null && key >= range.start && key <= range.end;
}
