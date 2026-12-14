import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { EmailFieldElement, PasswordFieldElement, SwitchElement, TextareaFieldElement } from '../../main/index.js';
import { EmailField, PasswordField, Switch, TextareaField } from '../../main/react/index.js';

describe('the textarea, email, password and switch components', () => {
  it('set their props and report the user\'s changes', () => {
    const onText = vi.fn();
    const onSwitch = vi.fn();
    const { container, rerender } = render(
      <>
        <TextareaField label="Note" value="a" rows={3} maxRows={6} onChange={onText} />
        <PasswordField label="Password" autoComplete="new-password" />
        <Switch label="News" checked onChange={onSwitch} />
        <EmailField label="Email" value="jane@example.com" />
      </>,
    );
    const [textarea, password, toggle, email] = [...container.children] as [
      TextareaFieldElement,
      PasswordFieldElement,
      SwitchElement,
      EmailFieldElement,
    ];

    expect(textarea.localName).toMatch(/^internal-textarea-field-\d+$/);
    expect(password.localName).toMatch(/^internal-password-field-\d+$/);
    expect(toggle.localName).toMatch(/^internal-switch-\d+$/);
    expect(email.localName).toMatch(/^internal-email-field-\d+$/);
    expect(email.value).toBe('jane@example.com');
    expect([textarea.value, textarea.rows, textarea.maxRows]).toEqual(['a', 3, 6]);
    expect(password.autocomplete).toBe('new-password');
    expect(toggle.checked).toBe(true);

    act(() => {
      textarea.dispatchEvent(new Event('input'));
      toggle.dispatchEvent(new Event('change'));
    });
    expect(onText).toHaveBeenCalledWith('a');
    expect(onSwitch).toHaveBeenCalledWith(true);

    // A prop that goes gets its default.
    rerender(
      <>
        <TextareaField label="Note" value="a" />
        <PasswordField label="Password" />
        <Switch label="News" checked />
      </>,
    );
    expect([textarea.rows, textarea.maxRows]).toEqual([2, Infinity]);
  });
});
