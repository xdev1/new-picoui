import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type {
  DatePicker,
  DatePickerConfig,
  DatePickerTheme,
  I18nAdapter,
} from '../../../../main/components/shared/date-picker/index.js';
import { createDatePicker, createDatePickerTheme } from '../../../../main/components/shared/date-picker/index.js';

const containers = new WeakMap<DatePicker, HTMLElement>();

// A picker rendered into a container in the document.
function mount(config: DatePickerConfig = {}): DatePicker {
  const picker = createDatePicker(config);
  const container = document.createElement('div');

  document.body.append(container);
  picker.render(container);
  containers.set(picker, container);

  return picker;
}

function shadowOf(picker: DatePicker): ShadowRoot {
  const root = containers.get(picker)?.shadowRoot;

  if (!root) {
    throw new Error('The picker is not rendered');
  }

  return root;
}

function all(picker: DatePicker, selector: string): HTMLElement[] {
  return [...shadowOf(picker).querySelectorAll<HTMLElement>(selector)];
}

function one<E extends HTMLElement = HTMLElement>(picker: DatePicker, selector: string): E {
  const element = shadowOf(picker).querySelector<E>(selector);

  if (element === null) {
    throw new Error(`Nothing matches ${selector}`);
  }

  return element;
}

const cell = (picker: DatePicker, date: string) => one(picker, `[data-date="${date}"]`);
const titles = (picker: DatePicker) => all(picker, '.title').map((title) => title.textContent);
const chosen = (picker: DatePicker) => all(picker, '.cell--chosen').map((each) => each.dataset['date']);
const inRange = (picker: DatePicker) => all(picker, '.cell--in-range').map((each) => each.dataset['date']);
const digits = (picker: DatePicker) => all(picker, '.digits').map((box) => (box as HTMLInputElement).value);
const focused = (picker: DatePicker) => (shadowOf(picker).activeElement as HTMLElement | null)?.dataset['date'];

// The picker renders once all changes of the moment are made: in a microtask.
const settle = () => new Promise<void>((resolve) => queueMicrotask(resolve));

function press(element: HTMLElement, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });

  element.dispatchEvent(event);

  return event;
}

// What the user types into a time box, done with Enter or by leaving it.
function type(box: HTMLInputElement, text: string): void {
  box.value = text;
  box.dispatchEvent(new Event('change', { bubbles: true }));
}

// An adapter whose language the test switches.
function adapterOf(texts: Readonly<Record<string, string>> = {}) {
  const listeners = new Set<() => void>();
  let locale = 'de-DE';

  const i18n: I18nAdapter = {
    currentLocale: () => locale,
    translate: vi.fn((_namespace, key) => texts[key] ?? null),
    onChange: (listener) => {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
  };

  const switchTo = (next: string) => {
    locale = next;
    listeners.forEach((listener) => listener());
  };

  return { i18n, switchTo, listeners };
}

describe('createDatePicker', () => {
  beforeEach(() => {
    vi.spyOn(Temporal.Now, 'plainDateISO').mockReturnValue(Temporal.PlainDate.from('2026-03-15'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  describe('render', () => {
    it('renders into the shadow root of the container, at once', () => {
      const picker = mount();
      const root = shadowOf(picker);

      expect(root.children).toHaveLength(1);
      expect(root.firstElementChild?.className).toBe('base');
      expect(titles(picker)).toEqual(['March 2026']);
      expect(all(picker, '[data-date]')).toHaveLength(31);
      expect(root.adoptedStyleSheets).toHaveLength(1);
    });

    it('all pickers share one stylesheet; the app\'s styles make another', () => {
      const sheetOf = (picker: DatePicker) => shadowOf(picker).adoptedStyleSheets[0];
      const styled = mount({ styles: '.cell { color: red; }' });

      expect(sheetOf(mount())).toBe(sheetOf(mount()));
      expect(sheetOf(styled)).not.toBe(sheetOf(mount()));
      expect(sheetOf(styled)).toBe(sheetOf(mount({ styles: '.cell { color: red; }' })));
    });

    it('pickers with the same theme share a stylesheet, whatever the object; another theme makes another', () => {
      const sheetOf = (picker: DatePicker) => shadowOf(picker).adoptedStyleSheets[0];
      const teal = () => createDatePickerTheme({ cellSelectedBackgroundColor: 'teal' });

      expect(sheetOf(mount({ theme: teal() }))).toBe(sheetOf(mount({ theme: teal() })));
      expect(sheetOf(mount({ theme: teal() }))).not.toBe(sheetOf(mount()));
      expect(sheetOf(mount({ theme: createDatePickerTheme() }))).toBe(sheetOf(mount()));
    });

    it('a theme without one of its keys throws when the picker is made', () => {
      const theme: Partial<DatePickerTheme> = createDatePickerTheme();

      delete theme.borderColor;

      expect(() => createDatePicker({ theme: theme as DatePickerTheme })).toThrow(TypeError);
    });

    it('uses a shadow root the container has already', () => {
      const container = document.createElement('div');
      const root = container.attachShadow({ mode: 'open' });

      root.innerHTML = '<p>Old</p>';
      createDatePicker().render(container);

      expect(container.shadowRoot).toBe(root);
      expect(root.querySelector('p')).toBeNull();
      expect(root.querySelector('.title')?.textContent).toBe('March 2026');
    });

    it('takes over the markup of the server: the same elements, without its style element', async () => {
      const onChange = vi.fn();
      const config = { value: '2026-12-04', onChange };
      const [, serverMarkup = ''] = /^<template shadowrootmode="open">(.*)<\/template>$/s.exec(
        createDatePicker(config).renderToString(),
      ) ?? [];

      const container = document.createElement('div');
      const root = container.attachShadow({ mode: 'open' });

      root.innerHTML = serverMarkup;
      document.body.append(container);

      const base = root.querySelector('.base');
      const day = root.querySelector<HTMLElement>('[data-date="2026-12-10"]');

      expect(root.querySelector('style')).not.toBeNull();

      const picker = createDatePicker(config);

      picker.render(container);
      containers.set(picker, container);

      expect(root.querySelector('style')).toBeNull();
      expect(root.adoptedStyleSheets).toHaveLength(1);
      expect(root.querySelector('.base')).toBe(base);
      expect(cell(picker, '2026-12-10')).toBe(day);

      day?.click();
      await settle();

      expect(onChange).toHaveBeenCalledWith('2026-12-10');
      expect(chosen(picker)).toEqual(['2026-12-10']);
    });
  });

  describe('the value', () => {
    it('starts as the config\'s', () => {
      const picker = mount({ value: '2026-12-04' });

      expect(picker.value).toBe('2026-12-04');
      expect(titles(picker)).toEqual(['December 2026']);
      expect(chosen(picker)).toEqual(['2026-12-04']);
      expect(cell(picker, '2026-12-04').getAttribute('aria-selected')).toBe('true');
      expect(cell(picker, '2026-12-05').getAttribute('aria-selected')).toBe('false');
    });

    it('a click on a day chooses it, and tells the app', async () => {
      const onChange = vi.fn();
      const picker = mount({ onChange });

      cell(picker, '2026-03-20').click();

      expect(picker.value).toBe('2026-03-20');
      expect(onChange).toHaveBeenCalledExactlyOnceWith('2026-03-20');

      await settle();
      expect(chosen(picker)).toEqual(['2026-03-20']);
    });

    it('a second click clears it', () => {
      const onChange = vi.fn();
      const picker = mount({ value: '2026-03-20', onChange });

      cell(picker, '2026-03-20').click();

      expect(picker.value).toBe('');
      expect(onChange).toHaveBeenCalledExactlyOnceWith('');
    });

    it('set by the app, it is shown and fires no onChange', async () => {
      const onChange = vi.fn();
      const picker = mount({ onChange });

      picker.value = '2026-04-10';
      await settle();

      expect(titles(picker)).toEqual(['April 2026']);
      expect(chosen(picker)).toEqual(['2026-04-10']);
      expect(onChange).not.toHaveBeenCalled();
    });

    it('what does not fit the mode is left out', () => {
      const picker = mount({ value: '2026-12' });

      expect(picker.value).toBe('');

      picker.value = 'tomorrow';
      expect(picker.value).toBe('');
    });

    it('several days', async () => {
      const onChange = vi.fn();
      const picker = mount({ selectionMode: 'dates', onChange });

      cell(picker, '2026-03-20').click();
      cell(picker, '2026-03-10').click();
      await settle();

      expect(onChange.mock.calls).toEqual([['2026-03-20'], ['2026-03-10,2026-03-20']]);
      expect(chosen(picker)).toEqual(['2026-03-10', '2026-03-20']);
      expect(one(picker, '[role="grid"]').getAttribute('aria-multiselectable')).toBe('true');
    });

    it('a range, shown up to the cell under the pointer while it waits for its end', async () => {
      const onChange = vi.fn();
      const picker = mount({ selectionMode: 'dateRange', onChange });

      cell(picker, '2026-03-10').click();
      cell(picker, '2026-03-13').dispatchEvent(new Event('pointerover', { bubbles: true }));
      await settle();

      expect(inRange(picker)).toEqual(['2026-03-10', '2026-03-11', '2026-03-12', '2026-03-13']);
      expect(chosen(picker)).toEqual(['2026-03-10']);

      one(picker, '.picker').parentElement?.dispatchEvent(new Event('pointerleave'));
      await settle();
      expect(inRange(picker)).toEqual(['2026-03-10']);

      cell(picker, '2026-03-12').click();
      await settle();

      expect(onChange.mock.calls).toEqual([['2026-03-10'], ['2026-03-10,2026-03-12']]);
      expect(inRange(picker)).toEqual(['2026-03-10', '2026-03-11', '2026-03-12']);
      expect(chosen(picker)).toEqual(['2026-03-10', '2026-03-12']);
      expect(cell(picker, '2026-03-11').getAttribute('aria-selected')).toBe('true');
    });

    it('a week, by a click on any of its days', async () => {
      const picker = mount({ selectionMode: 'week' });

      expect(one(picker, '[role="grid"]').classList.contains('grid--weeks')).toBe(true);

      cell(picker, '2026-03-18').click();
      await settle();

      expect(picker.value).toBe('2026-W12');
      expect(chosen(picker)).toEqual([
        '2026-03-15',
        '2026-03-16',
        '2026-03-17',
        '2026-03-18',
        '2026-03-19',
        '2026-03-20',
        '2026-03-21',
      ]);
    });

    it('a month, in the year\'s sheet', async () => {
      const picker = mount({ selectionMode: 'month', value: '2026-07' });

      expect(titles(picker)).toEqual(['2026']);
      expect(all(picker, '[data-date]')).toHaveLength(12);
      expect(cell(picker, '2026-07-01').textContent).toBe('2026Jul');

      cell(picker, '2026-02-01').click();
      await settle();

      expect(picker.value).toBe('2026-02');
      expect(chosen(picker)).toEqual(['2026-02-01']);
    });
  });

  describe('the sheets', () => {
    it('the arrows turn them', async () => {
      const picker = mount();

      expect(one(picker, '[data-action="next"]').getAttribute('aria-label')).toBe('Next month');

      one(picker, '[data-action="next"]').click();
      await settle();
      expect(titles(picker)).toEqual(['April 2026']);

      one(picker, '[data-action="previous"]').click();
      one(picker, '[data-action="previous"]').click();
      await settle();
      expect(titles(picker)).toEqual(['February 2026']);
    });

    it('an arrow that leads nowhere is disabled, and stays', async () => {
      const picker = mount({
        minDate: Temporal.PlainDate.from('2026-03-10'),
        maxDate: Temporal.PlainDate.from('2026-04-20'),
      });
      const [previous, next] = all(picker, '.header .arrow');

      expect(previous?.getAttribute('aria-disabled')).toBe('true');
      expect(next?.hasAttribute('aria-disabled')).toBe(false);

      previous?.click();
      next?.click();
      await settle();

      expect(titles(picker)).toEqual(['April 2026']);
      expect(all(picker, '.header .arrow')).toEqual([previous, next]);
      expect(previous?.hasAttribute('aria-disabled')).toBe(false);
      expect(next?.getAttribute('aria-disabled')).toBe('true');
    });

    it('days outside the limits and disabled weekends cannot be chosen', () => {
      const picker = mount({ minDate: Temporal.PlainDate.from('2026-03-10'), disableWeekends: true });

      cell(picker, '2026-03-09').click();
      cell(picker, '2026-03-14').click();

      expect(picker.value).toBe('');
      expect(cell(picker, '2026-03-09').getAttribute('aria-disabled')).toBe('true');
      expect(cell(picker, '2026-03-09').hasAttribute('tabindex')).toBe(false);
      expect(cell(picker, '2026-03-16').hasAttribute('aria-disabled')).toBe(false);
    });

    it('a title leads up a view, a cell there down again', async () => {
      const picker = mount();

      one(picker, '.title').click();
      await settle();

      expect(titles(picker)).toEqual(['2026']);
      expect(all(picker, '[data-date]')).toHaveLength(12);
      expect(one(picker, '[data-action="next"]').getAttribute('aria-label')).toBe('Next year');

      one(picker, '.title').click();
      await settle();

      expect(titles(picker).join()).toMatch(/^2020\s–\s2029$/);
      expect(one(picker, '.title').getAttribute('aria-disabled')).toBe('true');

      cell(picker, '2027-01-01').click();
      await settle();
      cell(picker, '2027-07-01').click();
      await settle();

      expect(titles(picker)).toEqual(['July 2027']);
      expect(picker.value).toBe('');
    });

    it('resetView shows today\'s sheet again', async () => {
      const picker = mount({ value: '2031-07-04' });

      one(picker, '.title').click();
      picker.resetView();
      await settle();

      expect(titles(picker)).toEqual(['March 2026']);
      expect(picker.value).toBe('2031-07-04');
    });

    it('are as many as fit side by side', async () => {
      let report: (width: number) => void = () => {};
      const disconnect = vi.fn();

      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: ResizeObserverCallback) {
            report = (width) =>
              callback([{ contentRect: { width } } as ResizeObserverEntry], this as unknown as ResizeObserver);
          }

          observe() {}

          disconnect = disconnect;
        },
      );

      const picker = mount({ maxSheetCount: 3 });

      // Until measured: all the app allows.
      expect(titles(picker)).toEqual(['March 2026', 'April 2026', 'May 2026']);

      report(600);
      await settle();
      expect(titles(picker)).toEqual(['March 2026', 'April 2026']);
      expect(all(picker, 'button.arrow')).toHaveLength(2);
      expect(one(picker, '.live').textContent).toBe('March 2026, April 2026');

      report(200);
      await settle();
      expect(titles(picker)).toEqual(['March 2026']);

      report(5000);
      await settle();
      expect(titles(picker)).toHaveLength(3);

      picker.destroy();
      expect(disconnect).toHaveBeenCalledOnce();
    });
  });

  describe('update', () => {
    it('changes properties', async () => {
      const picker = mount({ value: '2026-03-10' });

      expect(all(picker, '[role="rowheader"]')).toHaveLength(0);
      expect(all(picker, '.cell--today')).toHaveLength(0);

      picker.update({ showWeekNumbers: true, highlightCurrent: true, highlightWeekends: true, accentuateHeader: true });
      await settle();

      expect(all(picker, '[role="rowheader"]').map((header) => header.textContent)).toEqual([
        '10',
        '11',
        '12',
        '13',
        '14',
      ]);
      expect(all(picker, '.cell--today').map((each) => each.dataset['date'])).toEqual(['2026-03-15']);
      expect(all(picker, '.cell.weekend')).toHaveLength(9);
      expect(one(picker, '.header').classList.contains('header--accentuated')).toBe(true);
      expect(picker.value).toBe('2026-03-10');
    });

    it('a property that is undefined changes nothing', async () => {
      const picker = mount({ showWeekNumbers: true });

      picker.update({ showWeekNumbers: undefined, highlightCurrent: true });
      await settle();

      expect(all(picker, '[role="rowheader"]')).toHaveLength(5);
    });

    it('a new selection mode reads the value again, and fires no onChange', async () => {
      const onChange = vi.fn();
      const picker = mount({ value: '2026-12-04', onChange });

      picker.update({ selectionMode: 'month' });
      await settle();

      expect(picker.value).toBe('');
      expect(titles(picker)).toEqual(['2026']);
      expect(onChange).not.toHaveBeenCalled();
    });

    it('the calendar sizes', async () => {
      const picker = mount({ value: '2026-02-10' });

      expect(all(picker, '[data-date]')).toHaveLength(28);

      picker.update({ calendarSize: 'maximal' });
      await settle();

      expect(all(picker, '[data-date]')).toHaveLength(42);
      expect(all(picker, '.cell--outside')).toHaveLength(14);
    });

    it('throws a RangeError for an invalid property, and keeps what it had', () => {
      const picker = mount({ maxSheetCount: 2 });

      expect(() => picker.update({ maxSheetCount: 4 })).toThrow(RangeError);
      expect(() => picker.update({ maxSheetCount: 1.5 })).toThrow(RangeError);
      expect(() => picker.update({ minuteStep: 0 })).toThrow(RangeError);
      expect(() => picker.update({ minuteStep: 61 })).toThrow(RangeError);
      expect(() => picker.update({ selectionMode: 'fortnight' as never })).toThrow(RangeError);
      expect(() => picker.update({ selectionMode: 'toString' as never })).toThrow(RangeError);
      expect(() => picker.update({ calendarSize: 'huge' as never })).toThrow(RangeError);
      expect(() => picker.update({ minDate: '2026-01-01' as never })).toThrow(RangeError);
      expect(titles(picker)).toHaveLength(2);
    });

    it('so does the config', () => {
      expect(() => createDatePicker({ maxSheetCount: 0 })).toThrow(RangeError);
      expect(() => createDatePicker({ selectionMode: 'nonsense' as never })).toThrow(RangeError);
    });
  });

  describe('the keyboard', () => {
    it('one cell is in the tab order: today\'s, or the chosen one', () => {
      const tabStops = (picker: DatePicker) =>
        all(picker, '[role="gridcell"][tabindex="0"]').map((each) => each.dataset['date']);

      expect(tabStops(mount())).toEqual(['2026-03-15']);
      expect(tabStops(mount({ value: '2026-03-20', maxSheetCount: 2 }))).toEqual(['2026-03-20']);
      expect(all(mount(), '[role="gridcell"][tabindex="-1"]')).toHaveLength(30);
    });

    it('the arrows move the focus, and the tab stop with it', async () => {
      const picker = mount();

      cell(picker, '2026-03-15').focus();

      expect(press(cell(picker, '2026-03-15'), 'ArrowRight').defaultPrevented).toBe(true);
      await settle();

      expect(focused(picker)).toBe('2026-03-16');
      expect(cell(picker, '2026-03-16').tabIndex).toBe(0);
      expect(cell(picker, '2026-03-15').tabIndex).toBe(-1);

      press(cell(picker, '2026-03-16'), 'ArrowDown');
      await settle();
      expect(focused(picker)).toBe('2026-03-23');
    });

    it('the sheets follow the focus', async () => {
      const picker = mount();

      cell(picker, '2026-03-15').focus();
      press(cell(picker, '2026-03-15'), 'PageDown');
      await settle();

      expect(titles(picker)).toEqual(['April 2026']);
      expect(focused(picker)).toBe('2026-04-15');

      press(cell(picker, '2026-04-15'), 'PageUp', { shiftKey: true });
      await settle();

      expect(titles(picker)).toEqual(['April 2025']);
      expect(focused(picker)).toBe('2025-04-15');
    });

    it('Enter and Space choose the cell', async () => {
      const onChange = vi.fn();
      const picker = mount({ selectionMode: 'dates', onChange });

      cell(picker, '2026-03-15').focus();

      expect(press(cell(picker, '2026-03-15'), 'Enter').defaultPrevented).toBe(true);
      expect(press(cell(picker, '2026-03-16'), ' ').defaultPrevented).toBe(true);
      await settle();

      expect(onChange.mock.calls).toEqual([['2026-03-15'], ['2026-03-15,2026-03-16']]);
      expect(focused(picker)).toBe('2026-03-15');
    });

    it('leaves other keys, and keys with Ctrl, Alt or Meta, to the browser', async () => {
      const picker = mount();
      const today = cell(picker, '2026-03-15');

      today.focus();

      expect(press(today, 'a').defaultPrevented).toBe(false);
      expect(press(today, 'Tab').defaultPrevented).toBe(false);
      expect(press(today, 'ArrowRight', { ctrlKey: true }).defaultPrevented).toBe(false);
      expect(press(today, 'ArrowRight', { altKey: true }).defaultPrevented).toBe(false);
      expect(press(today, 'Enter', { metaKey: true }).defaultPrevented).toBe(false);
      await settle();

      expect(focused(picker)).toBe('2026-03-15');
      expect(picker.value).toBe('');
    });

    it('a cell keeps its element and the focus when it is chosen', async () => {
      const picker = mount();
      const day = cell(picker, '2026-03-20');

      day.focus();
      day.click();
      await settle();

      expect(cell(picker, '2026-03-20')).toBe(day);
      expect(shadowOf(picker).activeElement).toBe(day);
      expect(day.tabIndex).toBe(0);
    });

    it('a view above has a tab stop too: the period the user came from', async () => {
      const picker = mount({ value: '2031-07-04' });

      one(picker, '.title').click();
      await settle();

      expect(one(picker, '[role="gridcell"][tabindex="0"]').dataset['date']).toBe('2031-07-01');
    });
  });

  describe('for assistive tech', () => {
    it('a grid named by its title, its cells by their full date', () => {
      const picker = mount({ maxSheetCount: 2 });
      const grids = all(picker, '[role="grid"]');

      expect(
        grids.map((grid) => shadowOf(picker).getElementById(grid.getAttribute('aria-labelledby') ?? '')?.textContent),
      )
        .toEqual(['March 2026', 'April 2026']);
      expect(grids[0]?.hasAttribute('aria-multiselectable')).toBe(false);
      expect(cell(picker, '2026-03-15').getAttribute('aria-label')).toBe('Sunday, March 15, 2026');
      expect(cell(picker, '2026-03-15').getAttribute('aria-current')).toBe('date');
      expect(cell(picker, '2026-03-16').hasAttribute('aria-current')).toBe(false);
    });

    it('rows of cells, and the days of the week as column headers', () => {
      const picker = mount({ showWeekNumbers: true });
      const rows = all(picker, '[role="row"]');
      const headers = all(picker, '[role="columnheader"]');

      expect(rows).toHaveLength(6);
      expect(headers.map((header) => header.getAttribute('aria-label'))).toEqual([
        'Week',
        'Sunday',
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
      ]);
      expect(rows[1]?.querySelectorAll('[role="rowheader"], [role="gridcell"]')).toHaveLength(8);
    });

    it('a live region names the sheets, and changes only with them', async () => {
      const picker = mount();
      const live = one(picker, '.live');
      const text = live.firstChild;

      expect(live.getAttribute('aria-live')).toBe('polite');
      expect(live.textContent).toBe('March 2026');

      cell(picker, '2026-03-20').click();
      await settle();
      expect(live.firstChild).toBe(text);

      one(picker, '[data-action="next"]').click();
      await settle();
      expect(live.textContent).toBe('April 2026');
    });
  });

  describe('the times', () => {
    it('a date\'s time: two boxes, and AM and PM where the locale has them', () => {
      const picker = mount({ selectionMode: 'dateTime', value: '2026-03-10T14:30' });

      expect(digits(picker)).toEqual(['02', '30']);
      expect(all(picker, '.digits').map((box) => box.getAttribute('aria-label'))).toEqual(['Hour', 'Minute']);
      expect(all(picker, '.meridiem-option').map((option) => [option.textContent, option.getAttribute('aria-pressed')]))
        .toEqual([['AM', 'false'], ['PM', 'true']]);
      expect(one(picker, '.time').getAttribute('aria-label')).toBe('Time');
    });

    it('no AM and PM with a 24-hour clock', () => {
      const picker = mount({ selectionMode: 'dateTime', value: '2026-03-10T14:30', i18n: adapterOf().i18n });

      expect(digits(picker)).toEqual(['14', '30']);
      expect(all(picker, '.meridiem')).toHaveLength(0);
    });

    it('AM and PM switch the half of the day', async () => {
      const onChange = vi.fn();
      const picker = mount({ selectionMode: 'dateTime', value: '2026-03-10T14:30', onChange });

      one(picker, '.meridiem-option--chosen').click();
      expect(onChange).not.toHaveBeenCalled();

      one(picker, '[data-action="meridiem"]').click();
      await settle();

      expect(picker.value).toBe('2026-03-10T02:30');
      expect(onChange).toHaveBeenCalledExactlyOnceWith('2026-03-10T02:30');
      expect(one(picker, '.meridiem-option--chosen').textContent).toBe('AM');
    });

    it('a typed number is taken when the user is done with the box', async () => {
      const onChange = vi.fn();
      const picker = mount({ selectionMode: 'dateTime', value: '2026-03-10T14:30', onChange });
      const [hour, minute] = all(picker, '.digits') as HTMLInputElement[];

      type(minute as HTMLInputElement, '5');
      type(hour as HTMLInputElement, '11');
      await settle();

      expect(onChange.mock.calls).toEqual([['2026-03-10T14:05'], ['2026-03-10T23:05']]);
      expect(digits(picker)).toEqual(['11', '05']);
      expect(all(picker, '.digits')).toEqual([hour, minute]);
    });

    it('a number the clock does not have is dropped', async () => {
      const onChange = vi.fn();
      const picker = mount({ selectionMode: 'dateTime', value: '2026-03-10T14:30', onChange });
      const [hour, minute] = all(picker, '.digits') as HTMLInputElement[];

      type(minute as HTMLInputElement, '60');
      type(hour as HTMLInputElement, '13');
      type(hour as HTMLInputElement, '');
      await settle();

      expect(onChange).not.toHaveBeenCalled();
      expect(digits(picker)).toEqual(['02', '30']);
    });

    it('only digits get into a box', () => {
      const picker = mount({ selectionMode: 'time' });
      const box = one(picker, '.digits');

      const insert = (data: string) => {
        const event = new InputEvent('beforeinput', { data, inputType: 'insertText', bubbles: true, cancelable: true });

        box.dispatchEvent(event);

        return event.defaultPrevented;
      };

      expect(insert('a')).toBe(true);
      expect(insert('1a')).toBe(true);
      expect(insert('7')).toBe(false);
      expect(insert('')).toBe(false);
    });

    it('the arrows up and down step a box, the minute by the minute step', async () => {
      const picker = mount({ selectionMode: 'time', value: '09:50', minuteStep: 15, i18n: adapterOf().i18n });
      const [hour, minute] = all(picker, '.digits');

      expect(press(minute as HTMLElement, 'ArrowUp').defaultPrevented).toBe(true);
      expect(picker.value).toBe('09:00');

      press(minute as HTMLElement, 'ArrowDown');
      press(hour as HTMLElement, 'ArrowDown');
      await settle();

      expect(picker.value).toBe('08:45');
      expect(digits(picker)).toEqual(['08', '45']);
      expect(press(hour as HTMLElement, 'ArrowLeft').defaultPrevented).toBe(false);
    });

    it('the wheel steps a box only while it has the focus', () => {
      const picker = mount({ selectionMode: 'time', value: '09:30' });
      const hour = one(picker, '.digits');

      const turn = (deltaY: number) => {
        const event = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });

        hour.dispatchEvent(event);

        return event.defaultPrevented;
      };

      expect(turn(-100)).toBe(false);
      expect(picker.value).toBe('09:30');

      hour.focus();

      expect(turn(-100)).toBe(true);
      expect(picker.value).toBe('10:30');

      // A trackpad's small deltas add up to a step.
      turn(20);
      turn(20);
      expect(picker.value).toBe('10:30');
      turn(20);
      expect(picker.value).toBe('09:30');
    });

    it('a box keeps the focus and its typed text when the picker renders', async () => {
      const picker = mount({ selectionMode: 'dateTime', value: '2026-03-10T14:30' });
      const hour = one<HTMLInputElement>(picker, '.digits');

      hour.focus();
      hour.value = '1';
      cell(picker, '2026-03-12').dispatchEvent(new Event('pointerover', { bubbles: true }));
      picker.update({ highlightCurrent: true });
      await settle();

      expect(all(picker, '.cell--today')).toHaveLength(1);
      expect(one(picker, '.digits')).toBe(hour);
      expect(shadowOf(picker).activeElement).toBe(hour);
      expect(hour.value).toBe('1');
    });

    it('a time enters the value with its date', async () => {
      const onChange = vi.fn();
      const picker = mount({ selectionMode: 'dateTime', onChange, i18n: adapterOf().i18n });

      type(one<HTMLInputElement>(picker, '.digits'), '8');
      expect(onChange).not.toHaveBeenCalled();
      expect(picker.value).toBe('');

      cell(picker, '2026-03-10').click();
      expect(onChange).toHaveBeenCalledExactlyOnceWith('2026-03-10T08:00');
    });

    it('a range of dates with times: each time below, with its date', async () => {
      const picker = mount({ selectionMode: 'dateTimeRange', value: '2026-03-10T08:00,2026-03-14T17:30' });

      expect(all(picker, '.time').map((time) => time.getAttribute('aria-label'))).toEqual(['From', 'To']);
      expect(all(picker, '.time-date').map((date) => date.textContent)).toEqual(['Mar 10, 2026', 'Mar 14, 2026']);
      expect(digits(picker)).toEqual(['08', '00', '05', '30']);

      picker.value = '';
      await settle();
      expect(all(picker, '.time-date').map((date) => date.textContent)).toEqual(['From', 'To']);
    });

    it('a picker of times has no sheets, and always a value', async () => {
      const onChange = vi.fn();
      const picker = mount({ selectionMode: 'timeRange', onChange, i18n: adapterOf().i18n });

      expect(picker.value).toBe('00:00,00:00');
      expect(all(picker, '.sheets')).toHaveLength(0);
      expect(one(picker, '.picker').classList.contains('picker--times-only')).toBe(true);
      expect(all(picker, '.time-label').map((label) => label.textContent)).toEqual(['From', 'To']);

      const boxes = all(picker, '.digits') as HTMLInputElement[];

      type(boxes[0] as HTMLInputElement, '8');
      type(boxes[2] as HTMLInputElement, '17');
      type(boxes[3] as HTMLInputElement, '30');
      await settle();

      expect(picker.value).toBe('08:00,17:30');
      expect(onChange).toHaveBeenLastCalledWith('08:00,17:30');
    });
  });

  describe('the adapter', () => {
    it('gives the locale and the texts; without a translation, the English text', () => {
      const { i18n } = adapterOf({ datePickerNavNextMonth: 'Nächster Monat' });
      const picker = mount({ i18n, showWeekNumbers: true });

      expect(titles(picker)).toEqual(['März 2026']);
      expect(all(picker, '.column-header').map((header) => header.textContent)).toEqual([
        'Mo',
        'Di',
        'Mi',
        'Do',
        'Fr',
        'Sa',
        'So',
      ]);
      expect(all(picker, '.header .arrow').map((arrow) => arrow.getAttribute('aria-label'))).toEqual([
        'Previous month',
        'Nächster Monat',
      ]);
      expect(i18n.translate).toHaveBeenCalledWith('ui', 'datePickerNavNextMonth', null, 'de-DE');
    });

    it('a new language renders again', async () => {
      const { i18n, switchTo } = adapterOf();
      const picker = mount({ i18n });

      switchTo('fr-FR');
      await settle();

      expect(titles(picker)).toEqual(['mars 2026']);
    });

    it('an invalid locale is en-US', () => {
      const picker = mount({ i18n: { currentLocale: () => 'not a locale', translate: () => null } });

      expect(titles(picker)).toEqual(['March 2026']);
    });
  });

  describe('destroy', () => {
    it('ends the picker\'s reactions: clicks, keys, the adapter', async () => {
      const onChange = vi.fn();
      const { i18n, switchTo, listeners } = adapterOf();
      const picker = mount({ onChange, i18n });
      const day = cell(picker, '2026-03-20');

      expect(listeners.size).toBe(1);

      picker.destroy();
      picker.destroy();

      day.click();
      press(day, 'Enter');
      one(picker, '[data-action="next"]').click();
      switchTo('en-US');
      await settle();

      expect(listeners.size).toBe(0);
      expect(onChange).not.toHaveBeenCalled();
      expect(picker.value).toBe('');
      expect(titles(picker)).toEqual(['März 2026']);
    });

    it('leaves a picker that still has its value and can be rendered again', async () => {
      const picker = mount({ value: '2026-03-20' });
      const container = document.createElement('div');

      picker.destroy();
      picker.value = '2026-04-10';
      await settle();

      expect(picker.value).toBe('2026-04-10');
      expect(titles(picker)).toEqual(['March 2026']);

      picker.render(container);
      expect(container.shadowRoot?.querySelector('.title')?.textContent).toBe('April 2026');
    });

    it('a second render moves the picker: the first place no longer reacts', async () => {
      const onChange = vi.fn();
      const picker = mount({ onChange });
      const second = document.createElement('div');
      const dayInFirst = cell(picker, '2026-03-20');

      document.body.append(second);
      picker.render(second);

      dayInFirst.click();
      expect(onChange).not.toHaveBeenCalled();

      second.shadowRoot?.querySelector<HTMLElement>('[data-date="2026-03-21"]')?.click();
      await settle();

      expect(onChange).toHaveBeenCalledExactlyOnceWith('2026-03-21');
      expect(second.shadowRoot?.querySelector('.cell--chosen')?.getAttribute('data-date')).toBe('2026-03-21');
    });
  });

  describe('another calendar system', () => {
    it('shows its months and years, and names a day as ISO 8601 does, a month by its own numbers', async () => {
      const picker = mount({ calendar: 'persian', value: '2026-12-04' });

      expect(titles(picker)).toEqual(['Azar 1405 AP']);
      expect(chosen(picker)).toEqual(['2026-12-04']);

      picker.update({ selectionMode: 'month' });
      picker.value = '1405-09';
      await settle();
      expect(picker.value).toBe('1405-09');
      expect(titles(picker)).toEqual(['1405 AP']);
    });

    it.each(['gregory', 'persian', 'hebrew', 'buddhist', 'islamic-umalqura', 'japanese'])(
      'renders every unit\'s sheet of "%s"',
      (calendar) => {
        for (const selectionMode of ['date', 'week', 'month', 'quarter', 'year'] as const) {
          const picker = mount({ calendar, selectionMode, showWeekNumbers: true });

          expect(all(picker, '.cell').length).toBeGreaterThan(0);
          picker.destroy();
        }
      },
    );

    it('throws for one that `Intl` does not have', () => {
      expect(() => createDatePicker({ calendar: 'martian' })).toThrow(RangeError);
    });
  });
});
