import { afterEach, describe, expect, it } from 'vitest';

import type { FieldOption } from '../../main/index.js';
import { SelectFieldElement } from '../../main/index.js';

customElements.define('browser-select-field', class extends SelectFieldElement {});

afterEach(() => {
  document.body.replaceChildren();
});

const LANGUAGES: readonly FieldOption[] = [
  { value: 'de', label: 'German' },
  { value: 'en', label: 'English' },
];

function mountForm(attributes: string): { form: HTMLFormElement; field: SelectFieldElement } {
  document.body.innerHTML = `<form><browser-select-field name="language" ${attributes}></browser-select-field></form>`;

  const form = document.querySelector('form')!;
  const field = form.querySelector<SelectFieldElement>('browser-select-field')!;

  field.options = LANGUAGES;

  return { form, field };
}

describe('the choice fields in a form', () => {
  it('submit one value, or one entry per value with `multiple`', () => {
    const { form, field } = mountForm('');

    field.value = 'de';
    expect(new FormData(form).getAll('language')).toEqual(['de']);

    field.multiple = true;
    field.values = ['de', 'en'];
    expect(new FormData(form).getAll('language')).toEqual(['de', 'en']);
  });

  it('stop the submit while required and empty, and reset to the app\'s values', () => {
    const { form, field } = mountForm('required');
    let submits = 0;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submits++;
    });

    form.requestSubmit();
    expect(submits).toBe(0);
    expect(field.validity.valueMissing).toBe(true);

    field.value = 'en';
    form.requestSubmit();
    expect(submits).toBe(1);

    form.reset();
    expect(field.value).toBe('en');
  });
});
