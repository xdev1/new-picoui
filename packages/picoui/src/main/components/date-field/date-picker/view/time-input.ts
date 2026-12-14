import type { TimeSlot } from '../core/selection-modes.js';
import { SELECTION_MODES } from '../core/selection-modes.js';
import { constant, twoDigits } from '../core/utils.js';
import type { DatePickerTextKey } from '../index.js';
import type { HtmlText } from './html.js';
import { attr, classMap, html } from './html.js';
import type { Selection } from './selection.js';

export { TimeInput };

// The two digit boxes of a time.
type TimePart = 'hours' | 'minutes';

type TimeInputParams = {
  selection: Selection;
  getLocale: () => string;
  getText: (key: DatePickerTextKey) => string;
  getMinuteStep: () => number;
  // The date a time belongs to, formatted; `null` before it is chosen.
  getDateOfTime: (slot: TimeSlot) => string | null;
  // A change of a time by the user.
  onChange: () => void;
};

// The wheel's distance (in pixels) of one step of a time box: about a notch of a mouse wheel.
const WHEEL_STEP_DISTANCE = 50;

// A wheel's delta in pixels, per `deltaMode` (pixels, lines, pages).
const WHEEL_DELTA_FACTORS = constant([1, 40, 800]);

// Whether a locale writes times on a 12-hour clock, and its names of the two halves of the day; read from `Intl`, cached
// (read on every render).
const twelveHourByLocale = new Map<string, boolean>();
const dayPeriodsByLocale = new Map<string, readonly [string, string]>();

// The time rows: per time two digit boxes, hour and minute (Material's digital input), and an AM/PM switch where the
// locale uses a 12-hour clock. The times live in the selection; this renders them and handles their events.
class TimeInput {
  readonly #params: TimeInputParams;
  // The digit box (its `data-focus`, `slot:part`) with typed text not yet taken: a render keeps the text.
  #draft: string | null = null;
  // The mouse wheel's distance not yet turned into a step.
  #wheelDelta = 0;

  constructor(params: TimeInputParams) {
    this.#params = params;
  }

  get draft(): string | null {
    return this.#draft;
  }

  // A row per time: a range "From" and "To", a date with its time "Time", a time alone none. The rows can be used
  // before a date is chosen: the time is kept and enters the value with the date.
  render(): HtmlText {
    const { selection, getText, getDateOfTime } = this.#params;
    const { kind, selectType } = SELECTION_MODES[selection.mode];
    const sideBySide = kind === 'calendar+time' && selectType === 'range';

    // `shown`: the label on screen; else only for assistive tech. Side by side, each time has its date small below it
    // (the label until the date is chosen), so it is clear which time belongs to which date.
    const row = (slot: TimeSlot, label: string | null, shown: boolean) =>
      html`<div class="cal-time-row" role="group"${attr('aria-label', label)}>${
        label === null || !shown ? null : html`<div class="cal-time-label">${label}</div>`
      }${this.#renderTime(slot)}${
        sideBySide ? html`<div class="cal-time-date">${getDateOfTime(slot) ?? label}</div>` : null
      }</div>`;

    // Under a sheet: smaller boxes and AM/PM horizontal; a range's two side by side with a dash between, their dates
    // below instead of labels (they fit with AM/PM).
    const classes = classMap({
      'cal-time-rows': true,
      'cal-time-rows--compact': kind === 'calendar+time',
      'cal-time-rows--side-by-side': sideBySide,
    });

    return html`<div class="${classes}">${
      selectType === 'range'
        ? [
          row('time1', getText('timeFrom'), !sideBySide),
          sideBySide ? html`<div class="cal-time-range-dash" aria-hidden="true">–</div>` : null,
          row('time2', getText('timeTo'), !sideBySide),
        ]
        : row('time1', kind === 'calendar+time' ? getText('time') : null, true)
    }</div>`;
  }

  // One listener per kind of event on the target, which stay across renders (see the view's `#listen`).
  listen(target: HTMLElement): void {
    // AM/PM keeps the hour within its half and swaps the half: PM at 9 am is 21:00.
    target.addEventListener('click', (event) => {
      const option = event.target instanceof Element
        ? event.target.closest<HTMLElement>('[data-action="meridiem"]')
        : null;

      if (option !== null) {
        const slot = slotOf(option);
        const { hours, minutes } = this.#params.selection.getTime(slot);

        this.#change(slot, (hours % 12) + Number(option.dataset['index']) * 12, minutes);
      }
    });
    target.addEventListener('focusin', (event) => digitBox(event)?.select());
    // Digits only, also pasted or dropped (a drop's text is in its `dataTransfer`); deleting stays possible.
    target.addEventListener('beforeinput', (event) => {
      const inserted = event.data ?? event.dataTransfer?.getData('text/plain') ?? '';

      if (digitBox(event) !== null && /\D/.test(inserted)) {
        event.preventDefault();
      }
    });
    target.addEventListener('input', (event) => {
      this.#draft = digitBox(event)?.dataset['focus'] ?? this.#draft;
    });
    // Taken on `change` (Enter or leaving the box); an invalid number puts the old text back.
    target.addEventListener('change', (event) => {
      const box = digitBox(event);

      if (box !== null) {
        const typed = box.value.trim();
        const text = /^\d{1,2}$/.test(typed) ? this.#type(slotOf(box), partOf(box), Number(typed)) : null;

        this.#draft = null;
        box.value = text ?? box.defaultValue;
      }
    });
    target.addEventListener('keydown', (event) => {
      const box = digitBox(event);
      const { key, altKey, ctrlKey, metaKey } = event;

      if (box !== null && (key === 'ArrowUp' || key === 'ArrowDown') && !altKey && !ctrlKey && !metaKey) {
        event.preventDefault();
        this.#step(slotOf(box), partOf(box), key === 'ArrowUp' ? 1 : -1);
      }
    });
    // Only while the box has the focus: scrolling the page over the picker never changes the time. A step per
    // `WHEEL_STEP_DISTANCE` (a trackpad sends many small deltas); up raises the value.
    target.addEventListener('wheel', (event) => {
      const box = digitBox(event);

      if (box === null || !box.matches(':focus')) {
        this.#wheelDelta = 0;

        return;
      }

      event.preventDefault();
      this.#wheelDelta += event.deltaY * (WHEEL_DELTA_FACTORS[event.deltaMode] ?? 1);

      if (Math.abs(this.#wheelDelta) >= WHEEL_STEP_DISTANCE) {
        this.#step(slotOf(box), partOf(box), this.#wheelDelta < 0 ? 1 : -1);
        this.#wheelDelta = 0;
      }
    }, { passive: false });
  }

  #renderTime(slot: TimeSlot): HtmlText {
    const { selection, getLocale, getText } = this.#params;
    const { hours, minutes } = selection.getTime(slot);
    const twelveHour = uses12HourClock(getLocale());

    const digits = (part: TimePart, label: string, text: string) =>
      html`<input class="cal-time-digits" type="text" inputmode="numeric" maxlength="2" autocomplete="off" aria-label="${label}" value="${text}" data-slot="${slot}" data-part="${part}" data-focus="${slot}:${part}">`;

    const meridiem = !twelveHour
      ? null
      : html`<div class="cal-time-meridiem" role="group" aria-label="${getText('timeMeridiem')}">${
        dayPeriodNames(getLocale()).map((label, index) => {
          const selected = (hours >= 12 ? 1 : 0) === index;
          const classes = classMap({
            'cal-time-meridiem-option': true,
            'cal-time-meridiem-option--selected': selected,
          });

          return html`<button type="button" class="${classes}" aria-pressed="${String(selected)}"${
            attr('data-action', selected ? null : 'meridiem')
          } data-slot="${slot}" data-index="${index}" data-focus="${slot}:meridiem:${index}">${label}</button>`;
        })
      }</div>`;

    return html`<div class="cal-time-selector">${
      digits('hours', getText('timeHour'), hourText(hours, twelveHour))
    }<div class="cal-time-separator">:</div>${
      digits('minutes', getText('timeMinute'), twoDigits(minutes))
    }${meridiem}</div>`;
  }

  // A typed number: the time changes and the box's new text is returned; `null` for a number out of range. A typed
  // hour of a 12-hour clock (1 to 12) keeps the time's half of the day: "3" in the afternoon is 15:00.
  #type(slot: TimeSlot, part: TimePart, number: number): string | null {
    const time = this.#params.selection.getTime(slot);
    const twelveHour = uses12HourClock(this.#params.getLocale());

    if (part === 'minutes') {
      if (number > 59) {
        return null;
      }

      this.#change(slot, time.hours, number);

      return twoDigits(number);
    }

    const hours = twelveHour
      ? (number >= 1 && number <= 12 ? (number % 12) + (time.hours >= 12 ? 12 : 0) : null)
      : (number <= 23 ? number : null);

    if (hours === null) {
      return null;
    }

    this.#change(slot, hours, time.minutes);

    return hourText(hours, twelveHour);
  }

  // One step up or down; both ends wrap, the minutes by the minute step, to the next value on its grid (also from a
  // minute off it).
  #step(slot: TimeSlot, part: TimePart, direction: 1 | -1): void {
    const { hours, minutes } = this.#params.selection.getTime(slot);

    if (part === 'hours') {
      this.#change(slot, (hours + direction + 24) % 24, minutes);

      return;
    }

    const step = this.#params.getMinuteStep();
    const grid = direction > 0 ? (Math.floor(minutes / step) + 1) * step : (Math.ceil(minutes / step) - 1) * step;

    this.#change(slot, hours, grid >= 60 ? 0 : grid < 0 ? Math.floor(59 / step) * step : grid);
  }

  #change(slot: TimeSlot, hours: number, minutes: number): void {
    this.#draft = null;
    this.#params.selection.setTime(slot, { hours, minutes });
    this.#params.onChange();
  }
}

function digitBox(event: Event): HTMLInputElement | null {
  return event.target instanceof HTMLInputElement && event.target.dataset['part'] !== undefined ? event.target : null;
}

function slotOf(element: HTMLElement): TimeSlot {
  return element.dataset['slot'] === 'time2' ? 'time2' : 'time1';
}

function partOf(box: HTMLInputElement): TimePart {
  return box.dataset['part'] === 'minutes' ? 'minutes' : 'hours';
}

function hourText(hours: number, twelveHour: boolean): string {
  return twoDigits(twelveHour ? (hours % 12 === 0 ? 12 : hours % 12) : hours);
}

// So "en-GB-u-hc-h12" counts too.
function uses12HourClock(locale: string): boolean {
  let result = twelveHourByLocale.get(locale);

  if (result === undefined) {
    const { hourCycle } = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions();

    result = hourCycle === 'h11' || hourCycle === 'h12';
    twelveHourByLocale.set(locale, result);
  }

  return result;
}

// The `dayPeriod` of 9:00 and 21:00 on a 12-hour clock: "AM" and "PM", "a.m." and "p.m.", "오전" and "오후".
function dayPeriodNames(locale: string): readonly [string, string] {
  let result = dayPeriodsByLocale.get(locale);

  if (result === undefined) {
    const format = new Intl.DateTimeFormat(locale, { hour: 'numeric', hourCycle: 'h12' });

    const name = (hour: number) =>
      format.formatToParts(Temporal.PlainTime.from({ hour })).find((part) => part.type === 'dayPeriod')?.value
        ?? (hour < 12 ? 'AM' : 'PM');

    result = constant([name(9), name(21)] as const);
    dayPeriodsByLocale.set(locale, result);
  }

  return result;
}
