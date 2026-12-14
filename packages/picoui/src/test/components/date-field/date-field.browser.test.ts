import { afterEach, describe, expect, it } from 'vitest';

import { DateFieldElement } from '../../../main/index.js';

customElements.define('browser-date-field', class extends DateFieldElement {});

afterEach(() => {
  document.body.replaceChildren();
});

describe('DateFieldElement in a form', () => {
  it('submits its value, stops an empty required one, and opens its popover', () => {
    document.body.innerHTML =
      '<form><browser-date-field name="start" selection-mode="dateRange" required></browser-date-field></form>';

    const form = document.querySelector('form')!;
    const field = form.querySelector<DateFieldElement>('browser-date-field')!;
    const popup = field.shadowRoot!.querySelector<HTMLElement>('[part="popup"]')!;
    let submits = 0;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submits++;
    });

    form.requestSubmit();
    expect(submits).toBe(0);
    expect(field.validity.valueMissing).toBe(true);

    field.value = '2026-12-01,2026-12-14';
    expect(new FormData(form).get('start')).toBe('2026-12-01,2026-12-14');

    form.requestSubmit();
    expect(submits).toBe(1);

    field.shadowRoot!.querySelector<HTMLButtonElement>('[part="input"]')!.click();
    expect(popup.matches(':popover-open')).toBe(true);
  });
});
