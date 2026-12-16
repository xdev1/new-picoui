import { describe, expect, it } from 'vitest';

import { PasswordFieldElement } from '../../../main/index.js';

customElements.define('plain-password-field', class extends PasswordFieldElement {});

function mount(html: string): PasswordFieldElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as PasswordFieldElement;
}

describe('PasswordFieldElement', () => {
  it('hides the password until its button shows it, and hides it again on a reset', () => {
    const field = mount('<plain-password-field label="Password" value="secret"></plain-password-field>');
    // Through the shadow root each time: reading it runs a pending render.
    const input = () => field.shadowRoot!.querySelector('input')!;
    const reveal = () => field.shadowRoot!.querySelector<HTMLButtonElement>('.reveal-button')!;

    expect(input().type).toBe('password');
    expect(input().getAttribute('autocomplete')).toBe('off');
    expect(reveal().getAttribute('aria-label')).toBe('Show password');
    expect(reveal().getAttribute('aria-pressed')).toBe('false');
    expect(reveal().tabIndex).toBe(-1);

    reveal().click();

    expect(input().type).toBe('text');
    expect(reveal().getAttribute('aria-pressed')).toBe('true');
    expect(field.value).toBe('secret');

    field.formResetCallback();
    expect(input().type).toBe('password');
  });

  it('takes the app\'s autocomplete, and turns its button off while disabled', () => {
    const field = mount('<plain-password-field autocomplete="new-password" disabled></plain-password-field>');

    expect(field.shadowRoot!.querySelector('input')!.getAttribute('autocomplete')).toBe('new-password');
    expect(field.shadowRoot!.querySelector<HTMLButtonElement>('.reveal-button')!.disabled).toBe(true);
  });
});
