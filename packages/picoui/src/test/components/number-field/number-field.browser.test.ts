import { afterEach, describe, expect, it } from 'vitest';

import { NumberFieldElement } from '../../../main/index.js';

customElements.define('browser-number-field', class extends NumberFieldElement {});

afterEach(() => {
  document.body.replaceChildren();
});

describe('NumberFieldElement in a form', () => {
  it('submits its value as a plain number, and stops a submit out of range', () => {
    document.body.innerHTML = '<form><browser-number-field name="amount" max="100"></browser-number-field></form>';

    const form = document.querySelector('form')!;
    const field = form.querySelector<NumberFieldElement>('browser-number-field')!;
    let submits = 0;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submits++;
    });

    field.value = 1234.5;
    form.requestSubmit();
    expect(submits).toBe(0);
    expect(field.validity.rangeOverflow).toBe(true);

    field.value = 12.5;
    form.requestSubmit();
    expect(submits).toBe(1);
    expect(new FormData(form).get('amount')).toBe('12.5');
  });
});
