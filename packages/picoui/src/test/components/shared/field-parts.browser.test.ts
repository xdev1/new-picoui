import { afterEach, describe, expect, it } from 'vitest';

import { AppRootElement, NumberFieldElement, TextFieldElement } from '../../../main/index.js';
import { createUiTheme } from '../../../main/themes/index.js';

customElements.define('browser-error-text-field', class extends TextFieldElement {});
customElements.define('browser-error-number-field', class extends NumberFieldElement {});
customElements.define('browser-error-app-root', class extends AppRootElement {});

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

    // Reading the shadow root runs the pending render.
    void field.shadowRoot;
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

    // Reading the shadow root runs the pending render.
    void field.shadowRoot;
    expect(field.validity.badInput).toBe(true);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(message.hidden).toBe(false);
  });
});

describe('the message of a field by the theme\'s errorPlacement', () => {
  // A field with an error in a provider of the theme: the message's element, and the field's height.
  function fieldWithError(theme: Parameters<typeof createUiTheme>[0]) {
    document.body.innerHTML =
      '<browser-error-app-root><browser-error-text-field label="Name"></browser-error-text-field></browser-error-app-root>';

    const root = document.querySelector<AppRootElement>('browser-error-app-root')!;
    const field = document.querySelector<TextFieldElement>('browser-error-text-field')!;

    root.theme = createUiTheme(theme);

    // Reading the shadow root runs the pending render: the field as it shows.
    void field.shadowRoot;
    const empty = field.getBoundingClientRect().height;

    field.error = 'Taken already.';

    return { empty, field, message: field.shadowRoot!.querySelector<HTMLElement>('[part="error"]')! };
  }

  it('inline: in the flow, the field grows', () => {
    const { empty, field, message } = fieldWithError({ errorPlacement: 'inline' });

    expect(message.popover).toBeNull();
    expect(getComputedStyle(message).position).toBe('static');
    expect(field.getBoundingClientRect().height).toBeGreaterThan(empty);
  });

  it('overlay (the default): a popover right below the field, which keeps its height, while it has the focus', () => {
    const { empty, field, message } = fieldWithError({});

    expect(message.popover).toBe('manual');
    expect(message.matches(':popover-open')).toBe(false);
    expect(field.getBoundingClientRect().height).toBe(empty);

    field.focus();

    expect(message.matches(':popover-open')).toBe(true);
    expect(field.getBoundingClientRect().height).toBe(empty);
    expect(message.getBoundingClientRect().top).toBeGreaterThanOrEqual(field.getBoundingClientRect().bottom);
    expect(message.getBoundingClientRect().left).toBe(field.getBoundingClientRect().left);

    field.blur();

    expect(message.matches(':popover-open')).toBe(false);
  });

  it('overlay: in the top layer, so a container that clips its content does not cut it off', () => {
    const { field, message } = fieldWithError({});
    const box = document.querySelector<HTMLElement>('browser-error-app-root')!;

    box.style.display = 'block';
    box.style.overflow = 'hidden';
    box.style.height = `${field.getBoundingClientRect().height}px`;
    field.focus();

    const rect = message.getBoundingClientRect();

    expect(rect.top).toBeGreaterThanOrEqual(box.getBoundingClientRect().bottom);
    expect(document.elementsFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)).toContain(field);
  });

  it('overlay: gone when the message is', () => {
    const { field, message } = fieldWithError({});

    field.focus();
    field.error = '';

    // Reading the shadow root runs the pending render.
    void field.shadowRoot;
    expect(message.matches(':popover-open')).toBe(false);
  });
});
