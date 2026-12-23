import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppRootElement, DatePickerElement } from '../../../main/index.js';

customElements.define('plain-date-picker', class extends DatePickerElement {});
customElements.define('plain-date-picker-root', class extends AppRootElement {});

function mount(html: string): DatePickerElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as DatePickerElement;
}

// The picker's shadow root, inside the element's.
const pickerRootOf = (element: DatePickerElement) =>
  element.shadowRoot!.querySelector('[part="calendar"]')!.shadowRoot!;

// The element's render (reading its shadow root runs it), then the picker's, which renders a change in a microtask.
async function rendered(element: DatePickerElement): Promise<void> {
  expect(element.shadowRoot).not.toBeNull();
  await new Promise((resolve) => setTimeout(resolve));
}

const dayOf = (element: DatePickerElement, text: string) =>
  [...pickerRootOf(element).querySelectorAll<HTMLElement>('.cell')].find((each) => each.textContent === text)!;

describe('DatePickerElement', () => {
  // Another month than the values': a sheet that shows a value's month does so because of the value.
  beforeEach(() => {
    vi.spyOn(Temporal.Now, 'plainDateISO').mockReturnValue(Temporal.PlainDate.from('2026-03-15'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the picker in its shadow root, at the value\'s month', async () => {
    const element = mount('<plain-date-picker value="2026-12-04"></plain-date-picker>');

    await rendered(element);
    expect(element.value).toBe('2026-12-04');
    expect(pickerRootOf(element).textContent).toContain('December 2026');
  });

  it('takes a pick as the user\'s change', async () => {
    const element = mount('<plain-date-picker value="2026-12-04"></plain-date-picker>');
    const changes = vi.fn();

    element.addEventListener('change', changes);
    await rendered(element);
    dayOf(element, '20').click();

    expect(element.value).toBe('2026-12-20');
    expect(changes).toHaveBeenCalledOnce();
  });

  it('fires no change for a value set by the app, and leaves out what does not fit the mode', () => {
    const element = mount('<plain-date-picker selection-mode="week"></plain-date-picker>');
    const changes = vi.fn();

    element.addEventListener('change', changes);
    element.value = '2026-W49';
    expect(element.value).toBe('2026-W49');

    element.selectionMode = 'quarter';
    element.value = '2026-12-04';
    expect(element.value).toBe('');
    expect(changes).not.toHaveBeenCalled();
  });

  it('gives the picker its properties', async () => {
    const element = mount('<plain-date-picker value="2026-12-04" show-week-numbers></plain-date-picker>');

    await rendered(element);
    expect(element.showWeekNumbers).toBe(true);
    // The column of the week numbers.
    expect(pickerRootOf(element).querySelector('.row-header')).not.toBeNull();

    element.disableWeekends = true;
    await rendered(element);
    // Saturday, December 5th, 2026 is not selectable.
    dayOf(element, '5').click();
    expect(element.value).toBe('2026-12-04');
  });

  it('shows another calendar system, and a new picker with its value when it changes', async () => {
    const element = mount('<plain-date-picker calendar="persian" value="2026-12-04"></plain-date-picker>');

    await rendered(element);
    expect(pickerRootOf(element).textContent).toContain('Azar 1405');

    element.calendar = 'gregory';
    await rendered(element);
    expect(pickerRootOf(element).textContent).toContain('December 2026');
    expect(element.value).toBe('2026-12-04');
    expect(element.getAttribute('calendar')).toBe('gregory');
    expect(() => (element.calendar = 'martian')).toThrow(RangeError);
    expect(mount('<plain-date-picker calendar="martian"></plain-date-picker>').calendar).toBe('gregory');
  });

  it('checks its properties: an invalid one throws, an invalid attribute is the default', () => {
    const element = mount(
      '<plain-date-picker max-sheet-count="7" calendar-size="huge" minute-step="0"></plain-date-picker>',
    );

    expect([element.maxSheetCount, element.calendarSize, element.minuteStep]).toEqual([1, 'minimal', 1]);
    expect(() => (element.maxSheetCount = 4)).toThrow(RangeError);
    expect(() => (element.minuteStep = 61)).toThrow(RangeError);
    expect(() => (element.minDate = '2026-13-01')).toThrow(RangeError);
  });

  it('takes the provider\'s texts, and keeps its value when they change', async () => {
    document.body.innerHTML =
      '<plain-date-picker-root><plain-date-picker value="2026-12-04"></plain-date-picker></plain-date-picker-root>';

    const root = document.body.firstElementChild as AppRootElement;
    const element = root.firstElementChild as DatePickerElement;

    root.i18n = {
      currentLocale: () => 'de-DE',
      translate: () => null,
      onChange: () => () => {},
    };

    await rendered(element);
    expect(pickerRootOf(element).textContent).toContain('Dezember 2026');
    expect(element.value).toBe('2026-12-04');
  });
});
