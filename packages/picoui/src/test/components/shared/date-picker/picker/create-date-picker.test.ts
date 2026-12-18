import { afterEach, describe, expect, it, vi } from 'vitest';

import type {
  DatePicker,
  DatePickerConfig,
  I18nAdapter,
} from '../../../../../main/components/shared/date-picker/index.js';
import { createDatePicker } from '../../../../../main/components/shared/date-picker/index.js';

// The adapter's keys of the picker's texts (picoui's namespace, prefixed `datePicker`).
const GERMAN: Readonly<Record<string, string>> = {
  datePickerTimeFrom: 'Von',
  datePickerTimeTo: 'Bis',
  datePickerTime: 'Zeit',
  datePickerWeekNumberHeader: 'Woche',
};

const DE: I18nAdapter = { currentLocale: () => 'de-DE', translate: (_, key) => GERMAN[key] ?? null };

afterEach(() => {
  document.body.replaceChildren();
});

// The container of each picker, to find its shadow root.
const containers = new WeakMap<DatePicker, HTMLElement>();

function mount(config: DatePickerConfig = {}): DatePicker {
  const container = document.createElement('div');
  const picker = createDatePicker(config);

  document.body.append(container);
  picker.render(container);
  containers.set(picker, container);

  return picker;
}

const settle = () => new Promise<void>((resolve) => queueMicrotask(resolve));

const shadow = (picker: DatePicker) => containers.get(picker)!.shadowRoot!;
const title = (picker: DatePicker) => shadow(picker).querySelector('.cal-title')?.textContent;

const digitBoxes = (picker: DatePicker) => [
  ...shadow(picker).querySelectorAll<HTMLInputElement>('.cal-time-digits'),
];

function type(input: HTMLInputElement, text: string): void {
  input.value = text;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function press(input: HTMLInputElement, key: string): void {
  input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

const cell = (picker: DatePicker, text: string) =>
  [...shadow(picker).querySelectorAll<HTMLElement>('.cal-cell')].find((each) => each.textContent === text)!;

describe('createDatePicker', () => {
  it('has no value by default', () => {
    expect(mount().value).toBe('');
  });

  it('shows the month of its value', () => {
    const picker = mount({ value: '2026-03-15' });

    expect(picker.value).toBe('2026-03-15');
    expect(title(picker)).toBe('March 2026');
    expect(cell(picker, '15').classList).toContain('cal-cell--selected');
  });

  it('reads the value in the selection mode', () => {
    const picker = mount({ value: '2026-03', selectionMode: 'month' });

    expect(picker.value).toBe('2026-03');
    expect(title(picker)).toBe('2026');
  });

  it('drops a value that does not fit the selection mode', () => {
    const picker = mount();

    picker.value = '2026-W10';

    expect(picker.value).toBe('');
  });

  it('a click selects, and calls onChange', () => {
    const changes: string[] = [];
    const picker = mount({ value: '2026-03-15', onChange: (value) => changes.push(value) });

    cell(picker, '20').click();

    expect(picker.value).toBe('2026-03-20');
    expect(changes).toEqual(['2026-03-20']);
  });

  it('a range takes two clicks', async () => {
    const picker = mount({ selectionMode: 'dateRange', value: '2026-03-01,2026-03-02' });

    cell(picker, '10').click();
    await settle();
    expect(picker.value).toBe('2026-03-10');

    cell(picker, '5').click();
    expect(picker.value).toBe('2026-03-05,2026-03-10');
  });

  it('a one-day range reports both ends', async () => {
    const picker = mount({ selectionMode: 'dateRange', value: '2026-03-01,2026-03-02' });

    cell(picker, '10').click();
    await settle();
    cell(picker, '10').click();

    expect(picker.value).toBe('2026-03-10,2026-03-10');
  });

  it('setting the value calls no onChange', () => {
    let changes = 0;
    const picker = mount({ onChange: () => changes++ });

    picker.value = '2026-03-15';

    expect(changes).toBe(0);
  });

  it('update changes properties; an undefined one changes nothing', async () => {
    const picker = mount({ value: '2026-03-15', calendarSize: 'maximal' });
    const ones = () => [...shadow(picker).querySelectorAll('.cal-cell')].filter((each) => each.textContent === '1');

    picker.update({ minDate: Temporal.PlainDate.from('2026-03-10'), calendarSize: undefined });
    await settle();

    expect(cell(picker, '9').classList).toContain('cal-cell--disabled');
    // Still six weeks: the 1st of March and of April.
    expect(ones()).toHaveLength(2);
  });

  it('an invalid property throws a RangeError', () => {
    const picker = mount();

    expect(() => createDatePicker({ minuteStep: 0 })).toThrow(RangeError);
    expect(() => picker.update({ minuteStep: 7.5 })).toThrow(RangeError);
    expect(() => picker.update({ calendarSize: 'huge' as never })).toThrow(RangeError);
    expect(() => picker.update({ selectionMode: 'day' as never })).toThrow(RangeError);
    expect(() => picker.update({ minDate: new Date() as unknown as Temporal.PlainDate })).toThrow(RangeError);
  });

  it('disables the days before min-date', () => {
    const picker = mount({ value: '2026-03-15', minDate: Temporal.PlainDate.from('2026-03-10') });

    expect(cell(picker, '9').classList).toContain('cal-cell--disabled');
    expect(cell(picker, '10').classList).not.toContain('cal-cell--disabled');
  });

  it('selects weeks', () => {
    const picker = mount({ selectionMode: 'week', value: '2026-W12' });

    expect(picker.value).toBe('2026-W12');
    expect(title(picker)).toBe('March 2026');
  });

  it('a week is a row from the locale\'s first day, its number the ISO week of its Thursday', async () => {
    const selectedIn = (picker: DatePicker) =>
      [...shadow(picker).querySelectorAll('.cal-cell--selected')].map((each) => each.getAttribute('aria-label'));

    // en-US: the row from Sunday, March 15, 2026; its Thursday, March 19, is in ISO week 12 (Monday 16 to Sunday 22).
    const american = mount({ selectionMode: 'week', value: '2026-W10' });

    cell(american, '15').click();
    await settle();
    expect(american.value).toBe('2026-W12');
    expect(selectedIn(american)).toHaveLength(7);
    expect(selectedIn(american)[0]).toBe('Sunday, March 15, 2026');

    // de-DE: the row from Monday, March 16, exactly ISO week 12.
    const german = mount({ selectionMode: 'week', value: '2026-W12', i18n: DE });

    expect(selectedIn(german)[0]).toBe('Montag, 16. März 2026');
  });

  it('selects quarters', () => {
    const picker = mount({ selectionMode: 'quarter', value: '2026-Q2' });

    expect(picker.value).toBe('2026-Q2');
    expect(shadow(picker).querySelectorAll('.cal-cell')).toHaveLength(4);
  });

  it('a time mode shows the digit boxes and AM/PM in en-US', () => {
    const picker = mount({ selectionMode: 'time', value: '14:30' });
    const [hour, minute] = digitBoxes(picker);

    expect(picker.value).toBe('14:30');
    expect(hour?.value).toBe('02');
    expect(minute?.value).toBe('30');
    expect(shadow(picker).querySelector('[aria-pressed="true"]')?.textContent).toBe('PM');
  });

  it('a typed hour or minute is taken on change; an invalid one is put back', async () => {
    let changes = 0;
    const picker = mount({ selectionMode: 'time', value: '14:30', i18n: DE, onChange: () => changes++ });

    // Each render makes new boxes: they are looked up again.
    type(digitBoxes(picker)[0]!, '9');
    await settle();
    expect(picker.value).toBe('09:30');
    expect(digitBoxes(picker)[0]?.value).toBe('09');

    type(digitBoxes(picker)[1]!, '75');
    expect(digitBoxes(picker)[1]?.value).toBe('30');
    await settle();
    expect(picker.value).toBe('09:30');
    expect(changes).toBe(1);
  });

  it('a typed hour of a 12-hour clock keeps the half of the day', () => {
    const picker = mount({ selectionMode: 'time', value: '14:30' });

    type(digitBoxes(picker)[0]!, '3');
    expect(picker.value).toBe('15:30');
  });

  it('the arrow keys step and wrap, the minutes by the minute step', async () => {
    const picker = mount({ selectionMode: 'time', value: '23:50', minuteStep: 15, i18n: DE });

    press(digitBoxes(picker)[0]!, 'ArrowUp');
    expect(picker.value).toBe('00:50');
    await settle();

    press(digitBoxes(picker)[1]!, 'ArrowUp');
    expect(picker.value).toBe('00:00');
    await settle();

    press(digitBoxes(picker)[1]!, 'ArrowDown');
    expect(picker.value).toBe('00:45');
  });

  it('a box takes digits only', () => {
    const picker = mount({ selectionMode: 'time', value: '10:00', i18n: DE });
    const insert = (data: string) =>
      digitBoxes(picker)[0]!.dispatchEvent(
        new InputEvent('beforeinput', { data, inputType: 'insertText', bubbles: true, cancelable: true }),
      );

    expect(insert('7')).toBe(true);
    expect(insert('a')).toBe(false);
    expect(insert('1:')).toBe(false);
  });

  it('the mouse wheel steps a box only while it has the focus, one step per notch', async () => {
    const picker = mount({ selectionMode: 'time', value: '10:00', i18n: DE });
    const wheel = (deltaY: number) =>
      digitBoxes(picker)[0]!.dispatchEvent(new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true }));

    wheel(-100);
    expect(picker.value).toBe('10:00');

    digitBoxes(picker)[0]!.focus();
    wheel(-100);
    expect(picker.value).toBe('11:00');
    await settle();

    // A trackpad's small deltas add up.
    wheel(20);
    wheel(20);
    expect(picker.value).toBe('11:00');
    wheel(20);
    expect(picker.value).toBe('10:00');
  });

  it('a date with its time: the time row under the sheet', () => {
    const picker = mount({ selectionMode: 'dateTime', value: '2026-03-15T14:30', i18n: DE });

    expect(title(picker)).toBe('März 2026');
    expect(shadow(picker).querySelector('.cal-time-label')?.textContent).toBe('Zeit');
    expect(digitBoxes(picker).map((box) => box.value)).toEqual(['14', '30']);
    expect(shadow(picker).querySelector('.cal-time-rows--compact')).not.toBeNull();
  });

  it('a range of dates with times: From and To side by side', () => {
    const picker = mount({ selectionMode: 'dateTimeRange', value: '2026-03-15T08:00,2026-03-16T17:15', i18n: DE });

    const groups = [...shadow(picker).querySelectorAll('.cal-time-row')];

    // The labels only for assistive tech; a dash between.
    expect(groups.map((group) => group.getAttribute('aria-label'))).toEqual(['Von', 'Bis']);
    expect(shadow(picker).querySelector('.cal-time-label')).toBeNull();
    expect(shadow(picker).querySelector('.cal-time-range-dash')?.textContent).toBe('\u2013');
    // Each time with its date below it.
    expect([...shadow(picker).querySelectorAll('.cal-time-date')].map((date) => date.textContent)).toEqual([
      '15. März 2026',
      '16. März 2026',
    ]);
    expect(digitBoxes(picker).map((box) => box.value)).toEqual(['08', '00', '17', '15']);
    expect(shadow(picker).querySelector('.cal-time-rows--side-by-side')).not.toBeNull();
  });

  it('a time set before the date enters the value with the date', async () => {
    const picker = mount({ selectionMode: 'dateTime', value: '2026-03-01T00:00', i18n: DE });

    picker.value = '';
    await settle();
    type(digitBoxes(picker)[0]!, '9');
    expect(picker.value).toBe('');
    await settle();

    cell(picker, '15').click();
    expect(picker.value).toBe('2026-03-15T09:00');
  });

  it('AM/PM in the locale\'s own words', () => {
    const names = (locale: string) => {
      const picker = mount({ selectionMode: 'time', i18n: { currentLocale: () => locale, translate: () => null } });

      return [...shadow(picker).querySelectorAll('.cal-time-meridiem-option')].map((each) => each.textContent);
    };

    expect(names('en-US')).toEqual(['AM', 'PM']);
    expect(names('es-MX')).toEqual(['a.m.', 'p.m.']);
    expect(names('ko-KR')).toEqual(['오전', '오후']);
  });

  it('AM/PM swaps the half of the day', () => {
    const picker = mount({ selectionMode: 'time', value: '09:15' });

    shadow(picker).querySelector<HTMLButtonElement>('[aria-pressed="false"]')!.click();
    expect(picker.value).toBe('21:15');
  });

  it('a new selection mode reads the value again', () => {
    const picker = mount({ selectionMode: 'dateRange', value: '2026-03-01,2026-03-05' });

    picker.update({ selectionMode: 'dates' });
    expect(picker.value).toBe('2026-03-01,2026-03-05');

    picker.update({ selectionMode: 'month' });
    expect(picker.value).toBe('');
  });

  it('takes its texts and locale from the adapter', () => {
    const picker = mount({ selectionMode: 'timeRange', value: '08:00,17:00', i18n: DE });

    expect(shadow(picker).textContent).toContain('Von');
    expect(shadow(picker).textContent).toContain('Bis');
    // 24 hours in German: no AM/PM.
    expect(shadow(picker).querySelector('[aria-pressed]')).toBeNull();
    expect(digitBoxes(picker)[1]?.getAttribute('aria-label')).toBe('Minute');
  });

  it('starts in the month of today, and resetView goes back to it', async () => {
    // Not in December: a month off by one would show April (December has no month after it to show).
    const today = vi.spyOn(Temporal.Now, 'plainDateISO').mockReturnValue(Temporal.PlainDate.from('2026-03-15'));

    try {
      const picker = mount();

      expect(title(picker)).toBe('March 2026');

      picker.value = '2020-01-15';
      picker.resetView();
      await settle();

      expect(title(picker)).toBe('March 2026');
    } finally {
      today.mockRestore();
    }
  });

  it('resetView goes back to the month of today', async () => {
    const picker = mount({ value: '2020-01-15' });

    picker.resetView();
    await settle();

    expect(title(picker)).toBe(
      new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long' }).format(Temporal.Now.plainDateISO()),
    );
  });

  it('a focused box keeps its focus, its selection and its typed text across a render', async () => {
    const picker = mount({ selectionMode: 'dateTimeRange', value: '2026-03-15T08:00', i18n: DE });
    const box = digitBoxes(picker)[1]!;

    box.focus();
    box.value = '4';
    box.dispatchEvent(new Event('input', { bubbles: true }));
    box.setSelectionRange(1, 1);

    // A hover renders again.
    cell(picker, '20').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    await settle();

    const newBox = digitBoxes(picker)[1]!;

    expect(newBox).not.toBe(box);
    expect(shadow(picker).activeElement).toBe(newBox);
    expect(newBox.value).toBe('4');
    expect(newBox.selectionStart).toBe(1);
    expect(cell(picker, '18').classList).toContain('cal-cell--in-pending-range');
  });

  it('a step after typing shows the new time, not the typed text', async () => {
    const picker = mount({ selectionMode: 'time', value: '10:00', i18n: DE });
    const box = digitBoxes(picker)[0]!;

    box.focus();
    box.value = '1';
    box.dispatchEvent(new Event('input', { bubbles: true }));
    press(box, 'ArrowUp');
    await settle();

    expect(digitBoxes(picker)[0]?.value).toBe('11');
  });

  it('renders into the shadow root the server rendered, and as one on the server', () => {
    const container = document.createElement('div');
    const picker = createDatePicker({ value: '2026-03-15' });
    const html = picker.renderToString();

    expect(html).toMatch(/^<template shadowrootmode="open"><style>/);
    expect(html).toContain('March 2026');

    const root = container.attachShadow({ mode: 'open' });

    picker.render(container);
    expect(container.shadowRoot).toBe(root);
    expect(root.querySelector('.cal-title')?.textContent).toBe('March 2026');
  });

  it('destroy stops rendering', async () => {
    const picker = mount({ value: '2026-03-15' });

    picker.destroy();
    picker.value = '2026-05-01';
    await settle();

    expect(title(picker)).toBe('March 2026');
  });
});

describe('ARIA and the keyboard', () => {
  const focused = (picker: DatePicker) => shadow(picker).activeElement as HTMLElement | null;
  const key = (picker: DatePicker, name: string, shiftKey = false) =>
    focused(picker)!.dispatchEvent(
      new KeyboardEvent('keydown', { key: name, shiftKey, bubbles: true, cancelable: true }),
    );
  const tabStops = (
    picker: DatePicker,
  ) => [...shadow(picker).querySelectorAll<HTMLElement>('[role="gridcell"][tabindex="0"]')];

  async function focusGrid(picker: DatePicker): Promise<void> {
    tabStops(picker)[0]!.focus();
    await settle();
  }

  it('the sheet is a grid of rows, labelled by the title, with full names', () => {
    const picker = mount({ value: '2026-03-15', minDate: Temporal.PlainDate.from('2026-03-10') });
    const grid = shadow(picker).querySelector('[role="grid"]')!;

    expect(shadow(picker).getElementById(grid.getAttribute('aria-labelledby')!)?.textContent).toBe('March 2026');
    expect(grid.hasAttribute('aria-multiselectable')).toBe(false);
    expect(grid.querySelectorAll('[role="row"]')).toHaveLength(6);
    expect(grid.querySelector('[role="columnheader"]')?.getAttribute('aria-label')).toBe('Sunday');
    expect(cell(picker, '15').getAttribute('aria-label')).toBe('Sunday, March 15, 2026');
    expect(cell(picker, '15').getAttribute('aria-selected')).toBe('true');
    expect(cell(picker, '16').getAttribute('aria-selected')).toBe('false');
    expect(cell(picker, '9').getAttribute('aria-disabled')).toBe('true');
  });

  it('a range is multiselectable, and its days are selected', () => {
    const picker = mount({ selectionMode: 'dateRange', value: '2026-03-10,2026-03-12' });

    expect(shadow(picker).querySelector('[role="grid"]')?.getAttribute('aria-multiselectable')).toBe('true');
    expect(cell(picker, '11').getAttribute('aria-selected')).toBe('true');
  });

  it('today is the current date', () => {
    const today = Temporal.Now.plainDateISO();
    const picker = mount();

    expect(cell(picker, String(today.day)).getAttribute('aria-current')).toBe('date');
  });

  it('the week numbers are row headers of a column "Week"', () => {
    const picker = mount({ value: '2026-03-15', showWeekNumbers: true, i18n: DE });

    expect(shadow(picker).querySelector('[role="columnheader"]')?.getAttribute('aria-label')).toBe('Woche');
    expect(shadow(picker).querySelector('[role="rowheader"]')?.textContent).toBe('9');
  });

  it('the header has buttons, labelled per view', async () => {
    const picker = mount({ value: '2026-03-15' });
    const header = () => [...shadow(picker).querySelectorAll('.cal-header button')];

    expect(header().map((button) => button.getAttribute('aria-label'))).toEqual(['Previous month', null, 'Next month']);

    (header()[1] as HTMLButtonElement).click();
    await settle();

    expect(header().map((button) => button.getAttribute('aria-label'))).toEqual(['Previous year', null, 'Next year']);
  });

  it('a header button keeps its focus across the render it causes', async () => {
    const picker = mount({ value: '2026-03-15' });
    const next = shadow(picker).querySelector<HTMLButtonElement>('.cal-next')!;

    next.focus();
    next.click();
    await settle();

    expect(title(picker)).toBe('April 2026');
    expect(focused(picker)?.classList).toContain('cal-next');
  });

  it('the live region stays and tells the new sheet', async () => {
    const picker = mount({ value: '2026-03-15' });
    const live = shadow(picker).querySelector('[aria-live]')!;

    expect(live.textContent).toBe('March 2026');

    shadow(picker).querySelector<HTMLButtonElement>('.cal-next')!.click();
    await settle();

    expect(shadow(picker).querySelector('[aria-live]')).toBe(live);
    expect(live.textContent).toBe('April 2026');
  });

  it('one cell is in the tab order: the selected one, else today', () => {
    expect(tabStops(mount({ value: '2026-03-15' })).map((each) => each.textContent)).toEqual(['15']);
    expect(tabStops(mount()).map((each) => each.textContent)).toEqual([String(Temporal.Now.plainDateISO().day)]);
  });

  it('the arrows move the focus by a day and a week', async () => {
    const picker = mount({ value: '2026-03-15' });

    await focusGrid(picker);
    key(picker, 'ArrowRight');
    await settle();
    expect(focused(picker)?.textContent).toBe('16');

    key(picker, 'ArrowDown');
    await settle();
    expect(focused(picker)?.textContent).toBe('23');
    expect(tabStops(picker)).toEqual([focused(picker)]);

    key(picker, 'ArrowUp');
    await settle();
    key(picker, 'ArrowLeft');
    await settle();
    expect(focused(picker)?.textContent).toBe('15');
  });

  it('across the edge of the sheet, the sheet follows', async () => {
    const picker = mount({ value: '2026-03-31' });

    await focusGrid(picker);
    key(picker, 'ArrowRight');
    await settle();

    expect(title(picker)).toBe('April 2026');
    expect(focused(picker)?.getAttribute('aria-label')).toBe('Wednesday, April 1, 2026');
  });

  it('not past the min. date', async () => {
    const picker = mount({ value: '2026-03-01', minDate: Temporal.PlainDate.from('2026-03-01') });

    await focusGrid(picker);
    key(picker, 'ArrowLeft');
    await settle();

    expect(title(picker)).toBe('March 2026');
    expect(focused(picker)?.textContent).toBe('1');
  });

  it('Home and End go to the ends of the row', async () => {
    const picker = mount({ value: '2026-03-18' });

    await focusGrid(picker);
    key(picker, 'Home');
    await settle();
    expect(focused(picker)?.textContent).toBe('15');

    key(picker, 'End');
    await settle();
    expect(focused(picker)?.textContent).toBe('21');
  });

  it('Page Up and Page Down go a month, with Shift a year; the day stays within the month', async () => {
    const picker = mount({ value: '2026-03-31' });

    await focusGrid(picker);
    key(picker, 'PageDown');
    await settle();
    expect(focused(picker)?.getAttribute('aria-label')).toBe('Thursday, April 30, 2026');

    key(picker, 'PageUp', true);
    await settle();
    expect(focused(picker)?.getAttribute('aria-label')).toBe('Wednesday, April 30, 2025');
  });

  it('Enter and Space select', async () => {
    const changes: string[] = [];
    const picker = mount({ selectionMode: 'dates', value: '2026-03-15', onChange: (value) => changes.push(value) });

    await focusGrid(picker);
    key(picker, 'ArrowRight');
    await settle();
    key(picker, 'Enter');
    await settle();
    key(picker, 'ArrowRight');
    await settle();
    key(picker, ' ');

    expect(changes).toEqual(['2026-03-15,2026-03-16', '2026-03-15,2026-03-16,2026-03-17']);
  });

  it('the year view shows the year above each month', async () => {
    const picker = mount({ value: '2026-03-15' });

    shadow(picker).querySelector<HTMLButtonElement>('.cal-title')!.click();
    await settle();

    const years = [...shadow(picker).querySelectorAll('.cal-cell-year')].map((each) => each.textContent);

    expect(years).toHaveLength(12);
    expect(new Set(years)).toEqual(new Set(['2026']));
  });

  it('in the year view by month, and Enter goes down to the month', async () => {
    const picker = mount({ value: '2026-03-15' });

    shadow(picker).querySelector<HTMLButtonElement>('.cal-title')!.click();
    await settle();
    await focusGrid(picker);
    expect(focused(picker)?.getAttribute('aria-label')).toBe('March 2026');

    key(picker, 'ArrowDown');
    await settle();
    expect(focused(picker)?.getAttribute('aria-label')).toBe('July 2026');

    key(picker, 'Enter');
    await settle();
    expect(title(picker)).toBe('July 2026');
    expect(focused(picker)?.getAttribute('role')).toBe('gridcell');
  });

  it('one click selects: the focus on mouse down does not replace the cell before the click', async () => {
    for (
      const [mode, value, text] of [
        ['date', '2026-03-15', '20'],
        ['month', '2026-03', 'Jul'],
        ['quarter', '2026-Q1', ' 3'],
      ] as const
    ) {
      const changes: string[] = [];
      const picker = mount({ selectionMode: mode, value, onChange: (each) => changes.push(each) });
      const target = [...shadow(picker).querySelectorAll<HTMLElement>('[role="gridcell"]')].find((each) =>
        each.textContent?.includes(text)
      )!;

      // A browser's order: mouse down (which focuses the cell), the tasks in between, mouse up, click.
      target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      target.focus();
      await settle();
      target.click();

      expect(target.isConnected).toBe(true);
      expect(changes).toHaveLength(1);
    }
  });

  it('a cell keeps the focus across a render by the pointer', async () => {
    const picker = mount({ selectionMode: 'dateRange', value: '2026-03-15' });

    await focusGrid(picker);
    cell(picker, '20').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    await settle();

    expect(focused(picker)?.textContent).toBe('15');
  });

  it('renders the same ARIA to a string', () => {
    const html = createDatePicker({ value: '2026-03-15' }).renderToString();

    expect(html).toContain('role="grid"');
    expect(html).toContain('aria-label="Sunday, March 15, 2026"');
    expect(html).toContain('aria-live="polite"');
  });

  it('an arrow skips disabled items; Home and End go to the enabled ends of the row', async () => {
    // March 13, 2026 is a Friday.
    const picker = mount({ value: '2026-03-13', disableWeekends: true });
    const label = () => focused(picker)?.getAttribute('aria-label');

    await focusGrid(picker);
    key(picker, 'ArrowRight');
    await settle();
    expect(label()).toBe('Monday, March 16, 2026');

    key(picker, 'ArrowLeft');
    await settle();
    expect(label()).toBe('Friday, March 13, 2026');

    key(picker, 'Home');
    await settle();
    expect(label()).toBe('Monday, March 9, 2026');

    key(picker, 'End');
    await settle();
    expect(label()).toBe('Friday, March 13, 2026');
  });

  it('the tab stop is never on a disabled item: not a selected weekend, not today past the max.', () => {
    // March 14, 2026 is a Saturday.
    const weekend = mount({ value: '2026-03-14', disableWeekends: true });
    const past = mount({ value: '2026-03-14', minDate: Temporal.PlainDate.from('2026-03-20') });

    expect(tabStops(weekend).map((each) => each.getAttribute('aria-label'))).toEqual(['Monday, March 2, 2026']);
    expect(tabStops(past).map((each) => each.getAttribute('aria-label'))).toEqual(['Friday, March 20, 2026']);
  });

  it('a sheet with every item disabled keeps one tab stop', () => {
    const picker = mount({ value: '2026-03-14', maxDate: Temporal.PlainDate.from('2026-02-01') });

    expect(tabStops(picker)).toHaveLength(1);
  });

  it('no move past the max. date; a page past it goes to the last enabled day', async () => {
    const picker = mount({ value: '2026-03-10', maxDate: Temporal.PlainDate.from('2026-04-05') });
    const label = () => focused(picker)?.getAttribute('aria-label');

    await focusGrid(picker);
    key(picker, 'PageDown');
    await settle();
    expect(label()).toBe('Sunday, April 5, 2026');

    key(picker, 'ArrowRight');
    await settle();
    expect(label()).toBe('Sunday, April 5, 2026');

    key(picker, 'ArrowDown');
    await settle();
    expect(label()).toBe('Sunday, April 5, 2026');
  });
});

describe('several sheets (maxSheetCount)', () => {
  const titles = (picker: DatePicker) =>
    [...shadow(picker).querySelectorAll('.cal-title')].map((each) => each.textContent);

  const cellOf = (picker: DatePicker, sheet: number, text: string) =>
    [...shadow(picker).querySelectorAll<HTMLElement>(`[role="gridcell"][data-sheet="${sheet}"]`)].find((each) =>
      each.textContent === text
    )!;

  it('shows consecutive sheets, each a grid with its own title', () => {
    const picker = mount({ value: '2026-03-15', maxSheetCount: 2, calendarSize: 'maximal' });
    const grids = [...shadow(picker).querySelectorAll('[role="grid"]')];

    expect(titles(picker)).toEqual(['March 2026', 'April 2026']);
    expect(grids.map((grid) => shadow(picker).getElementById(grid.getAttribute('aria-labelledby')!)?.textContent))
      .toEqual(['March 2026', 'April 2026']);
    expect(shadow(picker).querySelector('[aria-live]')?.textContent).toBe('March 2026, April 2026');
  });

  it('the days of other months only at the outer edges: between the sheets, the neighbour shows them', () => {
    const picker = mount({ value: '2026-04-15', maxSheetCount: 2, calendarSize: 'maximal' });
    const adjacent = (sheet: number) =>
      [...shadow(picker).querySelectorAll(`.cal-cell--adjacent[data-sheet="${sheet}"]`)].map((each) =>
        each.getAttribute('aria-label')
      );

    // April 2026 starts on a Wednesday, May ends on a Sunday: six weeks each.
    expect(adjacent(0)).toEqual([
      'Sunday, March 29, 2026',
      'Monday, March 30, 2026',
      'Tuesday, March 31, 2026',
    ]);
    expect(adjacent(1)).toHaveLength(6);
    expect(adjacent(1)[0]).toBe('Monday, June 1, 2026');
  });

  it('the minimal size has none at the edges either', () => {
    const picker = mount({ value: '2026-04-15', maxSheetCount: 2, calendarSize: 'minimal' });

    expect(shadow(picker).querySelectorAll('.cal-cell--adjacent')).toHaveLength(0);
  });

  it('the arrows on the first and the last sheet move by one sheet', async () => {
    const picker = mount({ value: '2026-03-15', maxSheetCount: 3 });

    expect(shadow(picker).querySelectorAll('button.cal-prev')).toHaveLength(1);
    expect(shadow(picker).querySelectorAll('button.cal-next')).toHaveLength(1);

    shadow(picker).querySelector<HTMLButtonElement>('button.cal-next')!.click();
    await settle();
    expect(titles(picker)).toEqual(['April 2026', 'May 2026', 'June 2026']);

    shadow(picker).querySelector<HTMLButtonElement>('button.cal-prev')!.click();
    await settle();
    expect(titles(picker)).toEqual(['March 2026', 'April 2026', 'May 2026']);
  });

  it('the next arrow follows the last sheet: none past the max. date', () => {
    const picker = mount({ value: '2026-03-15', maxSheetCount: 2, maxDate: Temporal.PlainDate.from('2026-04-20') });

    expect(shadow(picker).querySelector('button.cal-next')?.getAttribute('aria-disabled')).toBe('true');
  });

  it('a range across the sheets', async () => {
    const picker = mount({ selectionMode: 'dateRange', value: '2026-03-01,2026-03-02', maxSheetCount: 2 });

    cellOf(picker, 0, '30').click();
    await settle();
    cellOf(picker, 1, '2').click();

    expect(picker.value).toBe('2026-03-30,2026-04-02');
  });

  it('the hovered end previews the range across the sheets', async () => {
    const picker = mount({ selectionMode: 'dateRange', value: '2026-03-30', maxSheetCount: 2 });

    cellOf(picker, 1, '2').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    await settle();

    expect(cellOf(picker, 0, '31').classList).toContain('cal-cell--in-pending-range');
    expect(cellOf(picker, 1, '1').classList).toContain('cal-cell--in-pending-range');
  });

  it('one tab stop for all sheets', () => {
    const picker = mount({ value: '2026-04-10', maxSheetCount: 2 });
    const stops = [...shadow(picker).querySelectorAll<HTMLElement>('[role="gridcell"][tabindex="0"]')];

    expect(stops.map((each) => each.getAttribute('aria-label'))).toEqual(['Friday, April 10, 2026']);
  });

  it('the keyboard goes across the sheets; off the last one, the sheets follow by one', async () => {
    const picker = mount({ value: '2026-03-31', maxSheetCount: 2 });
    const focused = () => shadow(picker).activeElement as HTMLElement;
    const press = (key: string) =>
      focused().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

    shadow(picker).querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')!.focus();
    await settle();

    press('ArrowRight');
    await settle();
    expect(titles(picker)).toEqual(['March 2026', 'April 2026']);
    expect(focused().getAttribute('aria-label')).toBe('Wednesday, April 1, 2026');

    press('PageDown');
    await settle();
    expect(titles(picker)).toEqual(['April 2026', 'May 2026']);
    expect(focused().getAttribute('aria-label')).toBe('Friday, May 1, 2026');

    press('ArrowUp');
    await settle();
    expect(titles(picker)).toEqual(['April 2026', 'May 2026']);
    expect(focused().getAttribute('aria-label')).toBe('Friday, April 24, 2026');
  });

  it('a title goes up from its own sheet; the years side by side', async () => {
    const picker = mount({ value: '2026-03-15', maxSheetCount: 2 });

    shadow(picker).querySelectorAll<HTMLButtonElement>('.cal-title')[1]!.click();
    await settle();

    expect(titles(picker)).toEqual(['2026', '2027']);
  });

  it('shows as many sheets as fit, at most maxSheetCount; more again when it grows', async () => {
    // jsdom has no layout: the observer is a stub that reports a width (16px a em, so a sheet takes 280px).
    let report: (width: number) => void = () => {};

    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: ResizeObserverCallback) {
          report = (width) =>
            callback([{ contentRect: { width } } as ResizeObserverEntry], this as unknown as ResizeObserver);
        }

        observe() {}

        disconnect() {}
      },
    );

    try {
      const picker = mount({ value: '2026-03-15', maxSheetCount: 3 });

      expect(titles(picker)).toHaveLength(3);

      report(600);
      await settle();
      expect(titles(picker)).toEqual(['March 2026', 'April 2026']);
      expect(shadow(picker).querySelectorAll('button.cal-next')).toHaveLength(1);

      report(200);
      await settle();
      expect(titles(picker)).toEqual(['March 2026']);

      report(2000);
      await settle();
      expect(titles(picker)).toHaveLength(3);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('an invalid sheet count throws a RangeError', () => {
    expect(() => createDatePicker({ maxSheetCount: 0 })).toThrow(RangeError);
    expect(() => createDatePicker({ maxSheetCount: 4 })).toThrow(RangeError);
    expect(() => createDatePicker().update({ maxSheetCount: 1.5 })).toThrow(RangeError);
  });
});
