import { afterEach, describe, expect, it } from 'vitest';

import { NumberFieldElement, TextFieldElement } from '../../../main/index.js';

customElements.define('browser-error-text-field', class extends TextFieldElement {});
customElements.define('browser-error-number-field', class extends NumberFieldElement {});

afterEach(() => {
  document.body.replaceChildren();
});

describe('the error of a field in a form', () => {
  it('is a custom error that stops the submit, until it is cleared', () => {
    document.body.innerHTML =
      '<form><browser-error-text-field name="name" value="Jane"></browser-error-text-field></form>';

    const form = document.querySelector('form')!;
    const field = form.querySelector<TextFieldElement>('browser-error-text-field')!;
    let submits = 0;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submits++;
    });

    field.error = 'Taken already.';
    form.requestSubmit();

    expect(field.validity.customError).toBe(true);
    expect(submits).toBe(0);

    field.error = '';
    form.requestSubmit();

    expect(field.validity.valid).toBe(true);
    expect(submits).toBe(1);
  });
});

describe('a field in a form with novalidate', () => {
  it('shows none of its own checks, only the error', () => {
    document.body.innerHTML = '<form novalidate><browser-error-text-field required></browser-error-text-field></form>';

    const field = document.querySelector<TextFieldElement>('browser-error-text-field')!;
    const input = field.shadowRoot!.querySelector<HTMLInputElement>('[part="input"]')!;
    const message = field.shadowRoot!.querySelector<HTMLElement>('[part="error"]')!;

    input.value = 'x';
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    input.dispatchEvent(new FocusEvent('blur'));

    expect(field.validity.valueMissing).toBe(true);
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(message.hidden).toBe(true);

    field.error = 'Required.';

    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(message.hidden).toBe(false);
    expect(message.textContent).toBe('Required.');
  });

  it('shows a bad input, which no schema knows of', () => {
    document.body.innerHTML = '<form novalidate><browser-error-number-field></browser-error-number-field></form>';

    const field = document.querySelector<NumberFieldElement>('browser-error-number-field')!;
    const input = field.shadowRoot!.querySelector<HTMLInputElement>('[part="input"]')!;
    const message = field.shadowRoot!.querySelector<HTMLElement>('[part="error"]')!;

    input.value = '1,5';
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    input.dispatchEvent(new FocusEvent('blur'));

    expect(field.validity.badInput).toBe(true);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(message.hidden).toBe(false);
  });
});
