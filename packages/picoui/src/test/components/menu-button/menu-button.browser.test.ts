import { describe, expect, it, vi } from 'vitest';

import type { MenuEntry } from '../../../main/index.js';
import { MenuButtonElement } from '../../../main/index.js';

customElements.define('test-browser-menu-button', class extends MenuButtonElement {});

const frames = (count = 3) =>
  new Promise<void>((resolve) => {
    const step = (left: number) => (left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1)));

    step(count);
  });

const itemsOf = (count: number): readonly MenuEntry[] =>
  Array.from({ length: count }, (_unused, index) => ({ label: `Item ${index}` }));

// A menu button at `top` (a CSS length) of the window, its menu open.
async function open(top: string, count: number): Promise<{ button: DOMRect; popup: HTMLElement }> {
  const field = document.createElement('test-browser-menu-button') as MenuButtonElement;

  field.textContent = 'Actions';
  field.items = itemsOf(count);
  field.style.cssText = `position: fixed; inset: ${top} auto auto 1rem;`;
  document.body.replaceChildren(field);
  field.shadowRoot!.querySelector<HTMLButtonElement>('.button')!.click();
  await frames();

  return {
    button: field.getBoundingClientRect(),
    popup: field.shadowRoot!.querySelector<HTMLElement>('[data-menu-popup]')!,
  };
}

describe('the menu button\'s popup in the browser', () => {
  it('opens below its button, as high as its items', async () => {
    const { button, popup } = await open('1rem', 3);
    const box = popup.getBoundingClientRect();

    expect(box.top).toBeGreaterThanOrEqual(button.bottom);
    expect(popup.scrollHeight).toBe(popup.clientHeight);
  });

  it('shows a longer menu whole while the window has room for it', async () => {
    const { popup } = await open('1rem', 14);

    expect(popup.clientHeight).toBeGreaterThan(320);
    expect(popup.clientHeight).toBeLessThan(window.innerHeight);
    expect(popup.scrollHeight).toBe(popup.clientHeight);
  });

  it('opens above a button at the window\'s bottom, when it fits there', async () => {
    const { button, popup } = await open('calc(100dvh - 3rem)', 3);
    const box = popup.getBoundingClientRect();

    expect(box.bottom).toBeLessThanOrEqual(button.top);
    expect(popup.scrollHeight).toBe(popup.clientHeight);
  });

  // `max-height: stretch` cuts it; a browser without it shows the popup past the window's edge.
  it.runIf(CSS.supports('max-height', 'stretch'))(
    'is cut to its room and scrolls when it fits on no side, on the side with room for some items',
    async () => {
      const below = await open('1rem', 200);
      const boxBelow = below.popup.getBoundingClientRect();

      expect(boxBelow.top).toBeGreaterThanOrEqual(below.button.bottom);
      expect(boxBelow.bottom).toBeLessThanOrEqual(window.innerHeight);
      expect(below.popup.scrollHeight).toBeGreaterThan(below.popup.clientHeight);

      const above = await open('calc(100dvh - 3rem)', 200);
      const boxAbove = above.popup.getBoundingClientRect();

      expect(boxAbove.top).toBeGreaterThanOrEqual(0);
      expect(boxAbove.bottom).toBeLessThanOrEqual(above.button.top);
      expect(above.popup.scrollHeight).toBeGreaterThan(above.popup.clientHeight);
    },
  );
});

describe('the menu button on a phone', () => {
  it('opens its menu as a sheet at the bottom of the window, a submenu over it', async () => {
    // A made-up phone: the menu's media query matches (the test's window is wide, its pointer fine).
    const real = window.matchMedia.bind(window);
    const phone = { matches: true, addEventListener: () => {}, removeEventListener: () => {} };
    const matchMedia = vi
      .spyOn(window, 'matchMedia')
      .mockImplementation((query) =>
        query.includes('pointer: coarse') ? (phone as unknown as MediaQueryList) : real(query)
      );

    const field = document.createElement('test-browser-menu-button') as MenuButtonElement;

    matchMedia.mockRestore();

    field.textContent = 'Actions';
    field.items = [{ label: 'Rename' }, { label: 'Export', submenu: [{ label: 'PDF' }] }];
    field.style.cssText = 'position: fixed; inset: 1rem auto auto 1rem;';
    document.body.replaceChildren(field);
    field.shadowRoot!.querySelector<HTMLButtonElement>('.button')!.click();
    await frames(20);

    const [popup, submenu] = [...field.shadowRoot!.querySelectorAll<HTMLElement>('[data-menu-popup]')];
    const box = popup!.getBoundingClientRect();

    expect(popup!.getAttribute('part')).toBe('sheet');
    expect(popup!.matches(':popover-open')).toBe(true);
    expect(Math.round(box.left)).toBe(0);
    expect(Math.round(box.width)).toBe(document.documentElement.clientWidth);
    expect(Math.round(box.bottom)).toBe(window.innerHeight);

    // Rows to touch.
    const items = [...popup!.querySelectorAll<HTMLElement>('.menu-popup__item')];

    expect(items[0]!.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);

    items[1]!.click();
    await frames(20);

    expect(submenu!.matches(':popover-open')).toBe(true);
    expect(getComputedStyle(popup!).visibility).toBe('hidden');
    expect(submenu!.textContent).toBe('Back to ExportPDF');
    expect(Math.round(submenu!.getBoundingClientRect().bottom)).toBe(window.innerHeight);
  });
});
