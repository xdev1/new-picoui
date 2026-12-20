import { describe, expect, it } from 'vitest';

import { EmailFieldElement } from '../../../main/index.js';

customElements.define('plain-email-field', class extends EmailFieldElement {});

function mount(html: string): EmailFieldElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as EmailFieldElement;
}

describe('EmailFieldElement', () => {
  it('has an email input, an envelope at its end, and autocomplete off by default', () => {
    const field = mount('<plain-email-field label="Email"></plain-email-field>');
    // Through the shadow root each time: reading it runs a pending render.
    const input = () => field.shadowRoot!.querySelector('input')!;

    expect(input().type).toBe('email');
    expect(input().getAttribute('autocomplete')).toBe('off');
    expect(field.shadowRoot!.querySelector('.end-icon svg')).not.toBeNull();

    field.autocomplete = 'email';
    expect(input().getAttribute('autocomplete')).toBe('email');
  });

  it('checks the address, after valueMissing, and drops the spaces at its ends', () => {
    const field = mount('<plain-email-field required></plain-email-field>');

    expect(field.validationMessage).toBe('Please fill in this field.');

    field.value = 'jane';
    expect(field.validationMessage).toBe('Please enter an email address.');

    field.value = 'jane@';
    expect(field.validationMessage).toBe('Please enter an email address.');

    field.value = '  jane@example.com ';
    expect(field.value).toBe('jane@example.com');
    expect(field.validationMessage).toBe('');

    // An address without a dot in its domain is valid, as in the browser.
    field.value = 'admin@localhost';
    expect(field.validationMessage).toBe('');
  });

  it('has no selection, like an email input, and selects its whole text', () => {
    const field = mount('<plain-email-field value="ada@example.com"></plain-email-field>');

    expect([field.selectionStart, field.selectionEnd, field.selectionDirection]).toEqual([null, null, null]);
    expect(() => field.select()).not.toThrow();
  });
});
