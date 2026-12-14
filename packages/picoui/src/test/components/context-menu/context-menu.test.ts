import { describe, expect, it, vi } from 'vitest';

import { ContextMenuElement } from '../../../main/index.js';

customElements.define('plain-context-menu', class extends ContextMenuElement {});

function mount(): { menu: ContextMenuElement; area: HTMLElement } {
  document.body.innerHTML = '<plain-context-menu><div tabindex="0">Area</div></plain-context-menu>';

  const menu = document.body.firstElementChild as ContextMenuElement;
  const area = menu.querySelector('div')!;

  // The menu gives the focus back to what had it (a right click focuses a focusable element).
  area.focus();

  return { menu, area };
}

const popupOf = (menu: ContextMenuElement) => menu.shadowRoot!.querySelector<HTMLElement>('[role="menu"]')!;

// Open: the focus is on its popup (jsdom's `:popover-open` does not follow the popover's stand-in).
const isOpen = (menu: ContextMenuElement) => menu.shadowRoot!.activeElement === popupOf(menu);

const rightClick = (target: HTMLElement) => {
  const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: 40, clientY: 30 });

  target.dispatchEvent(event);

  return event;
};

describe('ContextMenuElement', () => {
  it('opens at a right click inside its content, instead of the browser\'s menu, and calls the chosen item', () => {
    const { menu, area } = mount();
    const rename = vi.fn();

    menu.items = [{ label: 'Rename', onSelect: rename }, { label: 'Delete', danger: true }];

    const event = rightClick(area);

    expect(event.defaultPrevented).toBe(true);
    expect(isOpen(menu)).toBe(true);
    expect(popupOf(menu).style.left).toBe('40px');

    const items = [...menu.shadowRoot!.querySelectorAll<HTMLElement>('[role="menuitem"]')];

    expect(items.map((item) => item.textContent)).toEqual(['Rename', 'Delete']);

    items[0]!.click();

    expect(rename).toHaveBeenCalledOnce();
    expect(isOpen(menu)).toBe(false);
  });

  it('opens from the keyboard: Shift+F10 and the ContextMenu key', () => {
    const { menu, area } = mount();

    menu.items = [{ label: 'Rename' }];

    const key = new KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true, cancelable: true });

    area.dispatchEvent(key);
    expect(key.defaultPrevented).toBe(true);
    expect(isOpen(menu)).toBe(true);

    popupOf(menu).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(isOpen(menu)).toBe(false);

    area.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 0 }));
    expect(isOpen(menu)).toBe(true);
  });

  it('leaves the browser\'s menu without items, while disabled, and after an inner menu\'s', () => {
    const { menu, area } = mount();

    expect(rightClick(area).defaultPrevented).toBe(false);

    menu.items = [{ label: 'Rename' }];
    menu.disabled = true;
    expect(rightClick(area).defaultPrevented).toBe(false);

    menu.disabled = false;
    area.addEventListener('contextmenu', (event) => event.preventDefault(), { once: true });
    rightClick(area);
    expect(isOpen(menu)).toBe(false);
  });

  it('takes the items the app sets in its own listener on the clicked element', () => {
    const { menu, area } = mount();

    area.addEventListener('contextmenu', () => {
      menu.items = [{ label: 'For the area' }];
    });
    rightClick(area);

    expect(menu.shadowRoot!.querySelector('[role="menuitem"]')!.textContent).toBe('For the area');
  });
});
