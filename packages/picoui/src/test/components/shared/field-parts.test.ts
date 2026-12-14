import { describe, expect, it } from 'vitest';

import {
  CheckboxElement,
  CheckboxGroupElement,
  DateFieldElement,
  NumberFieldElement,
  RadioGroupElement,
  SelectFieldElement,
  TextFieldElement,
} from '../../../main/index.js';

type FieldWithError = HTMLElement & { error: string; validationMessage: string };

const FIELDS = {
  'error-text-field': class extends TextFieldElement {},
  'error-number-field': class extends NumberFieldElement {},
  'error-select-field': class extends SelectFieldElement {},
  'error-date-field': class extends DateFieldElement {},
  'error-checkbox': class extends CheckboxElement {},
  'error-checkbox-group': class extends CheckboxGroupElement {},
  'error-radio-group': class extends RadioGroupElement {},
};

for (const [tag, fieldClass] of Object.entries(FIELDS)) {
  customElements.define(tag, fieldClass);
}

const messageOf = (field: FieldWithError) => field.shadowRoot!.querySelector<HTMLElement>('[part="error"]')!;

describe.each(Object.keys(FIELDS))('the error of <%s>', (tag) => {
  it('shows at once and goes with \'\'', () => {
    document.body.innerHTML = `<${tag}></${tag}>`;

    const field = document.body.firstElementChild as FieldWithError;

    expect(field.error).toBe('');
    field.error = 'Taken already.';

    expect(field.getAttribute('error')).toBe('Taken already.');
    expect(messageOf(field).hidden).toBe(false);
    expect(messageOf(field).textContent).toBe('Taken already.');
    expect(field.shadowRoot!.querySelector('[aria-invalid="true"]')).not.toBeNull();
    expect(field.validationMessage).toBe('Taken already.');

    field.error = '';

    expect(messageOf(field).hidden).toBe(true);
    expect(field.shadowRoot!.querySelector('[aria-invalid="true"]')).toBeNull();
  });

  it('is the attribute error', () => {
    document.body.innerHTML = `<${tag} error="Wrong."></${tag}>`;

    const field = document.body.firstElementChild as FieldWithError;

    expect(field.error).toBe('Wrong.');
    expect(messageOf(field).textContent).toBe('Wrong.');
  });
});
