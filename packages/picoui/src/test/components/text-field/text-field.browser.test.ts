import { afterEach, describe, expect, it } from 'vitest';

import { AppRootElement, TextFieldElement } from '../../../main/index.js';
import { createUiTheme } from '../../../main/themes/index.js';

customElements.define('browser-text-field', class extends TextFieldElement {});
customElements.define(
  'browser-themed-provider',
  class extends AppRootElement {
    constructor() {
      super();
      this.theme = createUiTheme({ borderRadius: '7px' });
    }
  },
);

afterEach(() => {
  document.body.replaceChildren();
});

function mountForm(html: string): { form: HTMLFormElement; field: TextFieldElement } {
  document.body.innerHTML = `<form>${html}</form>`;

  const form = document.querySelector('form')!;

  return { form, field: form.querySelector<TextFieldElement>('browser-text-field')! };
}

const errorOf = (field: TextFieldElement) => field.shadowRoot!.querySelector<HTMLElement>('[part="error"]')!;

describe('TextFieldElement in a form', () => {
  it('submits its value under its name', () => {
    const { form, field } = mountForm('<browser-text-field name="city" value="Berlin"></browser-text-field>');

    expect(new FormData(form).get('city')).toBe('Berlin');

    field.value = 'Paris';
    expect(new FormData(form).get('city')).toBe('Paris');
    expect(field.form).toBe(form);
  });

  it('stops an invalid form\'s submit, shows its message and takes the focus', () => {
    const { form, field } = mountForm('<browser-text-field name="city" required></browser-text-field>');
    let submitted = false;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitted = true;
    });

    expect(field.checkValidity()).toBe(false);
    expect(errorOf(field).hidden).toBe(true);
    expect(field.validity.valueMissing).toBe(true);

    form.requestSubmit();

    expect(submitted).toBe(false);
    expect(errorOf(field).hidden).toBe(false);
    expect(document.activeElement).toBe(field);

    field.value = 'Rome';
    form.requestSubmit();
    expect(submitted).toBe(true);
  });

  it('follows the form\'s reset and a disabled fieldset', () => {
    document.body.innerHTML =
      '<form><fieldset><browser-text-field name="city" value="Berlin"></browser-text-field></fieldset></form>';

    const form = document.querySelector('form')!;
    const field = form.querySelector<TextFieldElement>('browser-text-field')!;

    field.value = 'Paris';
    form.reset();
    expect(field.value).toBe('Berlin');

    form.querySelector('fieldset')!.disabled = true;
    expect(field.shadowRoot!.querySelector('input')!.disabled).toBe(true);
    expect(new FormData(form).has('city')).toBe(false);
  });
});

describe('TextFieldElement with a theme', () => {
  it('takes its look from the theme', () => {
    document.body.innerHTML =
      '<browser-themed-provider><browser-text-field></browser-text-field></browser-themed-provider>';

    const frame = document.querySelector('browser-text-field')!.shadowRoot!.querySelector('[part="frame"]')!;

    expect(getComputedStyle(frame).borderTopLeftRadius).toBe('7px');
  });
});
