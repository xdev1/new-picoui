import { describe, expect, it, vi } from 'vitest';

import { TextareaFieldElement } from '../../../main/index.js';

customElements.define('plain-textarea-field', class extends TextareaFieldElement {});

function mount(html: string): TextareaFieldElement {
  document.body.innerHTML = `<form>${html}</form>`;

  return document.querySelector('plain-textarea-field')!;
}

describe('TextareaFieldElement', () => {
  it('is a text field of several lines', () => {
    const field = mount('<plain-textarea-field required minlength="3"></plain-textarea-field>');
    const textarea = field.shadowRoot!.querySelector('textarea')!;

    textarea.value = 'one\ntwo';
    textarea.dispatchEvent(new Event('input', { bubbles: true, composed: true }));

    expect(field.value).toBe('one\ntwo');
    expect(field.validationMessage).toBe('');

    field.value = '';
    expect(field.validationMessage).toBe('Please fill in this field.');
  });

  it('starts a new line on Enter, no submit', () => {
    const field = mount('<plain-textarea-field></plain-textarea-field>');
    const submit = vi.spyOn(HTMLFormElement.prototype, 'requestSubmit').mockImplementation(() => {});

    field.shadowRoot!.querySelector('textarea')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(submit).not.toHaveBeenCalled();
    submit.mockRestore();
  });

  it('has 2 rows by default, no maximum, and checks both', () => {
    const field = mount('<plain-textarea-field></plain-textarea-field>');

    expect(field.rows).toBe(2);
    expect(field.maxRows).toBe(Infinity);
    expect(field.shadowRoot!.querySelector('textarea')!.rows).toBe(2);

    field.rows = 4;
    field.maxRows = 8;

    expect(field.getAttribute('max-rows')).toBe('8');
    expect(field.shadowRoot!.querySelector('textarea')!.rows).toBe(4);

    field.maxRows = Infinity;
    expect(field.hasAttribute('max-rows')).toBe(false);
    expect(() => {
      field.rows = 0;
    }).toThrow(RangeError);
    expect(() => {
      field.maxRows = 1.5;
    }).toThrow(RangeError);
  });
});
