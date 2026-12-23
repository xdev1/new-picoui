import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DateFieldElement } from '../../../main/index.js';

customElements.define('plain-date-field', class extends DateFieldElement {});

function mount(html: string): DateFieldElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as DateFieldElement;
}

const shadow = (field: DateFieldElement) => field.shadowRoot!;

const buttonOf = (field: DateFieldElement) => shadow(field).querySelector<HTMLButtonElement>('[part="input"]')!;

const clearOf = (field: DateFieldElement) => shadow(field).querySelector<HTMLButtonElement>('.icon-button')!;

const errorOf = (field: DateFieldElement) => shadow(field).querySelector<HTMLElement>('[part="error"]')!;

// A day of the picker's month (its shadow root inside the field's popover).
const dayOf = (field: DateFieldElement, text: string) =>
  [...shadow(field).querySelector('[part="popup"] > div')!.shadowRoot!.querySelectorAll<HTMLElement>('.cell')]
    .find((each) => each.textContent === text)!;

describe('DateFieldElement', () => {
  // Another month than the values': a sheet that shows a value's month does so because of the value.
  beforeEach(() => {
    vi.spyOn(Temporal.Now, 'plainDateISO').mockReturnValue(Temporal.PlainDate.from('2026-03-15'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows its value in the locale, and the placeholder without one', () => {
    const field = mount('<plain-date-field label="Start" placeholder="Pick a day"></plain-date-field>');

    expect(buttonOf(field).textContent).toBe('Pick a day');

    field.value = '2026-12-04';
    expect(buttonOf(field).textContent).toBe('Dec 4, 2026');
    expect(buttonOf(field).getAttribute('aria-labelledby')).toBe('label-text value');
  });

  it('shows its value in its calendar system, a month by that calendar\'s numbers', () => {
    const field = mount('<plain-date-field label="Start" calendar="persian" value="2026-12-04"></plain-date-field>');

    expect(buttonOf(field).textContent).toBe('Azar 13, 1405 AP');

    field.selectionMode = 'month';
    field.value = '1405-09';
    expect(field.value).toBe('1405-09');
    expect(buttonOf(field).textContent).toBe('Azar 1405 AP');

    field.selectionMode = 'dateRange';
    field.value = '2026-12-01,2026-12-14';
    // `Intl` puts thin spaces around the dash.
    expect(buttonOf(field).textContent).toMatch(/^Azar 10\s–\s23, 1405 AP$/);
  });

  it('shows a clock for the time modes, a calendar for the others', () => {
    const field = mount('<plain-date-field selection-mode="time"></plain-date-field>');
    const icon = () => field.shadowRoot!.querySelector('.calendar-icon')!.innerHTML;
    const clock = icon();

    field.selectionMode = 'timeRange';
    const timeRange = icon();

    field.selectionMode = 'date';
    const calendar = icon();

    expect(new Set([clock, timeRange, calendar]).size).toBe(3);

    field.selectionMode = 'dateTime';
    expect(icon()).toBe(calendar);

    field.selectionMode = 'time';
    expect(icon()).toBe(clock);
  });

  it('shows every mode\'s value, and leaves out what does not fit the mode', () => {
    const field = mount('<plain-date-field selection-mode="week"></plain-date-field>');

    field.value = '2026-W49';
    expect(buttonOf(field).textContent).toBe('Week 49, 2026');

    field.selectionMode = 'dateRange';
    field.value = '2026-12-01,2026-12-14';
    // `Intl` puts thin spaces around the dash.
    expect(buttonOf(field).textContent!.replaceAll(/\s/g, ' ')).toBe('Dec 1 – 14, 2026');

    field.selectionMode = 'quarter';
    field.value = '2026-12-04';
    expect(field.value).toBe('');
  });

  it('takes a pick in the picker as the user\'s change', async () => {
    const field = mount('<plain-date-field></plain-date-field>');
    const changes = vi.fn();

    field.value = '2026-12-04';
    // The picker renders the value's month in a microtask.
    await new Promise((resolve) => setTimeout(resolve));
    field.addEventListener('change', changes);
    dayOf(field, '20').click();

    expect(field.value).toBe('2026-12-20');
    expect(changes).toHaveBeenCalledOnce();
  });

  it('has a clear button only with a value, and never when required', () => {
    const field = mount('<plain-date-field></plain-date-field>');

    expect(clearOf(field).hidden).toBe(true);

    field.value = '2026-12-04';
    expect(clearOf(field).hidden).toBe(false);

    clearOf(field).click();
    expect(field.value).toBe('');

    field.value = '2026-12-04';
    field.required = true;
    expect(clearOf(field).hidden).toBe(true);
  });

  it('shows a range\'s footer: what is picked so far, and Clear', () => {
    const field = mount('<plain-date-field></plain-date-field>');
    const footer = shadow(field).querySelector<HTMLElement>('[part="footer"]')!;
    const picked = shadow(field).querySelector<HTMLElement>('.picked')!;
    const clear = shadow(field).querySelector<HTMLButtonElement>('.footer-button')!;
    const changes = vi.fn();

    expect(footer.hidden).toBe(true);

    field.selectionMode = 'dateRange';
    // Reading the shadow root runs the batched render.
    void field.shadowRoot;
    expect(footer.hidden).toBe(false);
    expect(picked.textContent).toBe('');
    expect(clear.hidden).toBe(true);

    field.value = '2026-12-04';
    void field.shadowRoot;
    expect(picked.textContent).toBe('Dec 4, 2026 – …');
    expect(clear.hidden).toBe(false);
    expect(clear.textContent).toBe('Clear');

    field.value = '2026-12-01,2026-12-14';
    void field.shadowRoot;
    expect(picked.textContent!.replaceAll(/\s/g, ' ')).toBe('Dec 1 – 14, 2026');

    field.addEventListener('change', changes);
    clear.click();
    expect(field.value).toBe('');
    expect(changes).toHaveBeenCalledOnce();
  });

  it('is invalid while required and empty, and shows its message on a submit', () => {
    const field = mount('<plain-date-field required></plain-date-field>');

    expect(field.validationMessage).toBe('Please fill in this field.');

    field.dispatchEvent(new Event('invalid', { cancelable: true }));
    expect(errorOf(field).hidden).toBe(false);

    field.value = '2026-12-04';
    expect(errorOf(field).hidden).toBe(true);
  });

  it('goes back to the value the app set last on a form\'s reset', () => {
    const field = mount('<plain-date-field></plain-date-field>');

    field.value = '2026-12-04';
    dayOf(field, '20').click();
    field.formResetCallback();

    expect(field.value).toBe('2026-12-04');
  });

  it('checks its mode and its limits', () => {
    const field = mount('<plain-date-field selection-mode="nope" min-date="2026-02-30"></plain-date-field>');

    expect(field.selectionMode).toBe('date');
    expect(field.minDate).toBe('');
    expect(() => {
      field.selectionMode = 'nope' as 'date';
    }).toThrow(RangeError);
    expect(() => {
      field.maxDate = '31.12.2026';
    }).toThrow(RangeError);

    expect(() => {
      field.maxSheetCount = 4;
    }).toThrow(RangeError);

    field.maxSheetCount = 2;
    expect(field.getAttribute('max-sheet-count')).toBe('2');

    field.setAttribute('max-sheet-count', '1.5');
    expect(field.maxSheetCount).toBe(1);

    field.maxDate = '2026-12-31';
    expect(field.getAttribute('max-date')).toBe('2026-12-31');
  });
});
