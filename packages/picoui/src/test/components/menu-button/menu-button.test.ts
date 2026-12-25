import { describe, expect, it, vi } from 'vitest';

import { MenuButtonElement } from '../../../main/index.js';

customElements.define('plain-menu-button', class extends MenuButtonElement {});

function mount(html: string): MenuButtonElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as MenuButtonElement;
}

describe('MenuButtonElement', () => {
  it('marks a button with only an icon and no chevron, which keeps its size on a touch screen', () => {
    const icon = mount('<plain-menu-button aria-label="More" chevronless><svg></svg></plain-menu-button>');

    expect(icon.shadowRoot!.querySelector('.button')!.hasAttribute('data-icon-only')).toBe(true);

    const text = mount('<plain-menu-button>Actions</plain-menu-button>');

    expect(text.shadowRoot!.querySelector('.button')!.hasAttribute('data-icon-only')).toBe(false);
  });

  it('names its button by `aria-label`, and hides the chevron with `chevronless`', () => {
    const field = mount('<plain-menu-button aria-label="More" chevronless></plain-menu-button>');
    const button = field.shadowRoot!.querySelector<HTMLButtonElement>('.button')!;

    expect(button.getAttribute('aria-label')).toBe('More');
    expect(field.hasAttribute('chevronless')).toBe(true);

    field.removeAttribute('aria-label');
    // Reading the shadow root runs the batched render.
    void field.shadowRoot;

    expect(button.hasAttribute('aria-label')).toBe(false);
  });

  it('opens its menu and calls the chosen item\'s onSelect', () => {
    const field = mount('<plain-menu-button>Actions</plain-menu-button>');
    const edit = vi.fn();
    const button = field.shadowRoot!.querySelector<HTMLButtonElement>('.button')!;

    field.items = [{ label: 'Edit', onSelect: edit }, { label: 'Delete', danger: true }];

    expect(button.getAttribute('aria-haspopup')).toBe('menu');
    expect(button.getAttribute('aria-expanded')).toBe('false');

    button.click();
    expect(button.getAttribute('aria-expanded')).toBe('true');

    const items = [...field.shadowRoot!.querySelectorAll<HTMLElement>('[role="menuitem"]')];

    expect(items.map((item) => item.textContent)).toEqual(['Edit', 'Delete']);

    items[0]!.click();

    expect(edit).toHaveBeenCalledTimes(1);
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('has the button\'s variant, size and disabled, and a placement', () => {
    const field = mount('<plain-menu-button variant="nonsense"></plain-menu-button>');
    const button = field.shadowRoot!.querySelector<HTMLButtonElement>('.button')!;

    expect(field.variant).toBe('secondary');
    expect(field.size).toBe('medium');
    expect(field.placement).toBe('bottom-start');
    expect(() => {
      field.placement = 'left' as never;
    }).toThrow(RangeError);

    field.placement = 'bottom-end';
    expect(field.getAttribute('placement')).toBe('bottom-end');

    field.disabled = true;
    void field.shadowRoot;
    expect(button.disabled).toBe(true);
  });

  it('opens nothing while disabled, also from a click on its content', () => {
    const field = mount('<plain-menu-button disabled><span>Actions</span></plain-menu-button>');
    const listener = vi.fn();

    field.items = [{ label: 'Edit' }];
    field.addEventListener('click', listener);
    field.querySelector('span')!.click();

    expect(listener).not.toHaveBeenCalled();
    expect(field.shadowRoot!.querySelector('.button')!.getAttribute('aria-expanded')).toBe('false');
  });
});
