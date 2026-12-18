import type { CalendarSystem } from '../calendar/calendar-system.js';
import type { TimePart } from '../model/clock.js';
import { dayPeriodNames, partText, steppedTime, typedTime, uses12HourClock } from '../model/clock.js';
import type { PickerModel } from '../model/picker-model.js';
import type { TimeSlot } from '../model/picker-selection.js';
import type { Localizer } from '../texts/localizer.js';
import { constant } from '../utils.js';
import type { HtmlText } from './html.js';
import { attr, classNames, html } from './html.js';

export type { TimeRowsContext };
export { listenToTimeRows, renderTimeRows };

type TimeRowsContext = Readonly<{
  model: PickerModel;
  calendar: CalendarSystem;
  localizer: Localizer;
  // Runs an action of the user (see `createDatePicker`).
  perform: (action: () => void) => void;
}>;

// The distance (in pixels) the mouse wheel turns for one step of a time box: about a notch.
const WHEEL_STEP_DISTANCE = 50;

// A wheel's delta in pixels, by its `deltaMode` (pixels, lines, pages).
const wheelDeltaFactors = constant([1, 40, 800]);

// The time rows: per time two boxes of digits, hour and minute, and an AM/PM switch where the locale has a 12-hour
// clock. One row in a mode with one time, "From" and "To" in a range mode. They can be used before a date is chosen:
// the time enters the value with the date.
function renderTimeRows({ model, calendar, localizer }: TimeRowsContext): HtmlText {
  const { text } = localizer;
  const { unit, count } = model.mode;
  // Below the sheets the boxes are smaller, and a range's two times are side by side, so they fit in the width of a
  // sheet: each with its date below it, so it is clear which time belongs to which date.
  const belowSheets = unit !== null;
  const sideBySide = belowSheets && count === 'range';

  const row = (slot: TimeSlot, label: string | null) => {
    const period = model.selection.periods[slot];
    const labelShown = label !== null && !sideBySide;

    return html`<div class="time" role="group"${attr('aria-label', label)}>${
      labelShown ? html`<div class="time-label">${label}</div>` : null
    }${renderTime(slot, model.selection.times[slot], localizer)}${
      sideBySide ? html`<div class="time-date">${period === undefined ? label : calendar.dateText(period)}</div>` : null
    }</div>`;
  };

  const classes = classNames({ times: true, 'times--compact': belowSheets, 'times--side-by-side': sideBySide });

  return html`<div class="${classes}">${
    count === 'range'
      ? [
        row(0, text('timeFrom')),
        sideBySide ? html`<div class="time-dash" aria-hidden="true">–</div>` : null,
        row(1, text('timeTo')),
      ]
      : row(0, belowSheets ? text('time') : null)
  }</div>`;
}

function renderTime(slot: TimeSlot, time: Temporal.PlainTime, { locale, text }: Localizer): HtmlText {
  const twelveHour = uses12HourClock(locale());
  const afternoon = time.hour >= 12;

  const box = (part: TimePart, label: string) =>
    html`<input class="digits" type="text" inputmode="numeric" maxlength="2" autocomplete="off" aria-label="${label}" value="${
      partText(time, part, twelveHour)
    }" data-slot="${slot}" data-part="${part}">`;

  // The half of the day that is not the time's leads to it.
  const meridiem = (name: string, isAfternoon: boolean) =>
    html`<button type="button" class="${
      classNames({ 'meridiem-option': true, 'meridiem-option--chosen': isAfternoon === afternoon })
    }" aria-pressed="${String(isAfternoon === afternoon)}" data-slot="${slot}"${
      attr('data-action', isAfternoon === afternoon ? null : 'meridiem')
    }>${name}</button>`;

  const [morningName, afternoonName] = dayPeriodNames(locale());

  return html`<div class="time-boxes">${box('hour', text('timeHour'))}<div class="time-colon">:</div>${
    box('minute', text('timeMinute'))
  }${
    twelveHour
      ? html`<div class="meridiem" role="group" aria-label="${text('timeMeridiem')}">${meridiem(morningName, false)}${
        meridiem(afternoonName, true)
      }</div>`
      : null
  }</div>`;
}

// The events of the time rows, on the element they are rendered into (the markup changes, the listeners stay) until
// `signal` ends them.
function listenToTimeRows(
  base: HTMLElement,
  signal: AbortSignal,
  { model, localizer, perform }: TimeRowsContext,
): void {
  // The wheel's distance that has not made a step yet.
  let wheelDistance = 0;

  const timeOf = (slot: TimeSlot) => model.selection.times[slot];
  const twelveHour = () => uses12HourClock(localizer.locale());

  const step = (box: HTMLInputElement, direction: 1 | -1) => {
    const slot = slotOf(box);
    const time = steppedTime(timeOf(slot), partOf(box), direction, model.properties.minuteStep);

    perform(() => model.setTime(slot, time));
  };

  // AM/PM: the same time in the other half of the day.
  base.addEventListener('click', (event) => {
    const option = event.target instanceof Element
      ? event.target.closest<HTMLElement>('[data-action="meridiem"]')
      : null;

    if (option !== null) {
      const slot = slotOf(option);

      perform(() => model.setTime(slot, timeOf(slot).add({ hours: 12 })));
    }
  }, { signal });

  // A box that takes the focus has its digits selected: typing replaces them.
  base.addEventListener('focusin', (event) => digitBoxOf(event)?.select(), { signal });

  // Digits only, also pasted or dropped (a drop's text is in its `dataTransfer`); deleting stays possible.
  base.addEventListener('beforeinput', (event) => {
    const inserted = event.data ?? event.dataTransfer?.getData('text/plain') ?? '';

    if (digitBoxOf(event) !== null && /\D/.test(inserted)) {
      event.preventDefault();
    }
  }, { signal });

  // The typed number is taken when the user is done with the box (Enter, or leaving it); a number the clock does not
  // have is dropped. The box then shows its part of the time, with two digits.
  base.addEventListener('change', (event) => {
    const box = digitBoxOf(event);

    if (box === null) {
      return;
    }

    const slot = slotOf(box);
    const typed = /^\d{1,2}$/.test(box.value.trim()) ? Number(box.value) : Number.NaN;
    const time = typedTime(timeOf(slot), partOf(box), typed, twelveHour());

    if (time !== null) {
      perform(() => model.setTime(slot, time));
    }

    box.value = partText(timeOf(slot), partOf(box), twelveHour());
  }, { signal });

  base.addEventListener('keydown', (event) => {
    const box = digitBoxOf(event);
    const { key, altKey, ctrlKey, metaKey } = event;

    if (box !== null && (key === 'ArrowUp' || key === 'ArrowDown') && !altKey && !ctrlKey && !metaKey) {
      event.preventDefault();
      step(box, key === 'ArrowUp' ? 1 : -1);
    }
  }, { signal });

  // The wheel steps a box only while it has the focus: scrolling the page over the picker never changes a time. Up
  // raises the value; a trackpad's many small deltas add up to a step.
  base.addEventListener('wheel', (event) => {
    const box = digitBoxOf(event);

    if (box === null || !box.matches(':focus')) {
      wheelDistance = 0;

      return;
    }

    event.preventDefault();
    wheelDistance += event.deltaY * (wheelDeltaFactors[event.deltaMode] ?? 1);

    if (Math.abs(wheelDistance) >= WHEEL_STEP_DISTANCE) {
      step(box, wheelDistance < 0 ? 1 : -1);
      wheelDistance = 0;
    }
  }, { signal, passive: false });
}

// The box of digits an event happened in, or `null`.
function digitBoxOf(event: Event): HTMLInputElement | null {
  return event.target instanceof HTMLInputElement && event.target.dataset['part'] !== undefined ? event.target : null;
}

function slotOf(element: HTMLElement): TimeSlot {
  return element.dataset['slot'] === '1' ? 1 : 0;
}

function partOf(box: HTMLInputElement): TimePart {
  return box.dataset['part'] === 'minute' ? 'minute' : 'hour';
}
