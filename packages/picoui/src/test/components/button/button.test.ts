import { describe, expect, it, vi } from 'vitest';

import { ButtonElement } from '../../../main/index.js';

customElements.define('plain-button', class extends ButtonElement {});

function mount(html: string): ButtonElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as ButtonElement;
}

const inner = (button: ButtonElement) => button.shadowRoot!.querySelector('button')!;

describe('ButtonElement', () => {
  it('shows its content in a native button of type `button`', () => {
    const button = mount('<plain-button>Save</plain-button>');

    expect(inner(button).type).toBe('button');
    expect(inner(button).querySelector('slot')).not.toBeNull();
    expect(button.textContent).toBe('Save');
  });

  it('marks a button with only an icon, which keeps its size on a touch screen', () => {
    const icon = mount('<plain-button aria-label="Close"><svg></svg></plain-button>');

    expect(inner(icon).hasAttribute('data-icon-only')).toBe(true);

    const text = mount('<plain-button><svg></svg> Save</plain-button>');

    expect(inner(text).hasAttribute('data-icon-only')).toBe(false);
  });

  it('forwards its ARIA attributes to the native button, and takes them back', () => {
    const button = mount('<plain-button aria-label="Close" aria-pressed="true"></plain-button>');

    expect(inner(button).getAttribute('aria-label')).toBe('Close');
    expect(inner(button).getAttribute('aria-pressed')).toBe('true');

    button.setAttribute('aria-expanded', 'false');
    button.removeAttribute('aria-pressed');

    expect(inner(button).getAttribute('aria-expanded')).toBe('false');
    expect(inner(button).hasAttribute('aria-pressed')).toBe(false);
  });

  it('aria-disabled: only the look of a disabled button, it still fires its click', () => {
    const button = mount('<plain-button type="button" aria-disabled="true"></plain-button>');
    const clicks = vi.fn();

    button.addEventListener('click', clicks);
    inner(button).click();

    expect(inner(button).getAttribute('aria-disabled')).toBe('true');
    expect(inner(button).disabled).toBe(false);
    expect(clicks).toHaveBeenCalledOnce();
  });

  it('has the defaults for a missing or invalid attribute', () => {
    const button = mount('<plain-button type="x" variant="loud"></plain-button>');

    expect(button.type).toBe('submit');
    expect(button.variant).toBe('secondary');
    expect(button.size).toBe('medium');
  });

  it('reflects its properties, and throws on an invalid value', () => {
    const button = mount('<plain-button></plain-button>');

    button.type = 'reset';
    button.variant = 'subtle';
    button.danger = true;
    button.size = 'small';

    expect(button.getAttribute('type')).toBe('reset');
    expect(button.getAttribute('variant')).toBe('subtle');
    expect(button.hasAttribute('danger')).toBe(true);
    expect(button.getAttribute('size')).toBe('small');
    expect(() => {
      button.variant = 'loud' as 'primary';
    }).toThrow(RangeError);
  });

  it('disables its native button, also in a disabled fieldset', () => {
    const button = mount('<plain-button disabled></plain-button>');

    expect(inner(button).disabled).toBe(true);

    button.disabled = false;
    expect(inner(button).disabled).toBe(false);

    button.formDisabledCallback(true);
    expect(inner(button).disabled).toBe(true);
  });

  it('fires no click while disabled', () => {
    const button = mount('<plain-button disabled>Save</plain-button>');
    const listener = vi.fn();

    button.addEventListener('click', listener);
    button.click();
    expect(listener).not.toHaveBeenCalled();

    button.disabled = false;
    button.click();
    expect(listener).toHaveBeenCalledOnce();
  });
});
