import { describe, expect, it } from 'vitest';

import { SwitchElement } from '../../../main/index.js';

customElements.define('plain-switch', class extends SwitchElement {});

describe('SwitchElement', () => {
  it('is a checkbox with the switch role and its own required message', () => {
    document.body.innerHTML = '<plain-switch label="Notifications" required></plain-switch>';

    const field = document.querySelector<SwitchElement>('plain-switch')!;
    const input = field.shadowRoot!.querySelector('input')!;

    expect(input.type).toBe('checkbox');
    expect(input.getAttribute('role')).toBe('switch');
    expect(input.className).toBe('switch');
    expect(field.validationMessage).toBe('Please turn this on.');

    input.click();

    expect(field.checked).toBe(true);
    expect(field.validationMessage).toBe('');
  });
});
