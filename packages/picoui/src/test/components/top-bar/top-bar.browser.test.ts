import { describe, expect, it } from 'vitest';

import type { NavTreeItem } from '../../../main/index.js';
import { TopBarElement } from '../../../main/index.js';

customElements.define('test-browser-top-bar', class extends TopBarElement {});

const ITEMS: readonly NavTreeItem[] = [
  ...Array.from(
    { length: 8 },
    (_unused, index) => ({ id: `i${index}`, label: `Entry number ${index}`, href: `#i${index}` }),
  ),
  { id: 'users', label: 'Users', href: '#users', group: 'Administration' },
];

const frames = (count = 3) =>
  new Promise<void>((resolve) => {
    const step = (left: number) => (left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1)));

    step(count);
  });

async function mount(width: string): Promise<TopBarElement> {
  const bar = document.createElement('test-browser-top-bar') as TopBarElement;

  bar.style.width = width;
  bar.items = ITEMS;
  document.body.replaceChildren(bar);
  await frames();

  return bar;
}

const all = (bar: TopBarElement, selector: string) => [...bar.shadowRoot!.querySelectorAll<HTMLElement>(selector)];

describe('the top bar in the browser', () => {
  it('what does not fit goes into "More", and comes back with more room', async () => {
    const bar = await mount('30rem');
    const hidden = all(bar, '.entry-list > li[data-overflowing]');
    const more = bar.shadowRoot!.querySelector<HTMLElement & { items: readonly { label: string }[] }>('.more')!;

    expect(hidden.length).toBeGreaterThan(0);
    expect(hidden.length).toBeLessThan(ITEMS.length);
    expect(hidden.every((entry) => getComputedStyle(entry).visibility === 'hidden' && entry.inert)).toBe(true);
    expect(more.items).toHaveLength(hidden.length);
    expect(more.items.at(-1)!.label).toBe('Administration');

    bar.style.width = '120rem';
    await frames();
    expect(all(bar, '.entry-list > li[data-overflowing]')).toHaveLength(0);
    expect(bar.shadowRoot!.querySelector('.more')).toBeNull();
  });

  it('a menu opens in the top layer, below its entry', async () => {
    const bar = await mount('120rem');
    const entry = all(bar, '.tab').find((tab) => tab.textContent === 'Administration')!;

    entry.click();
    // It fades in with a tiny move down.
    await new Promise((resolve) => setTimeout(resolve, 300));

    const menu = bar.shadowRoot!.querySelector<HTMLElement>('[data-pane-menu]')!;

    expect(menu.matches(':popover-open')).toBe(true);
    // At the entry's start edge, or (no room there) at its end edge.
    const [box, anchor] = [menu.getBoundingClientRect(), entry.getBoundingClientRect()];

    expect(Math.round(box.left) === Math.round(anchor.left) || Math.round(box.right) === Math.round(anchor.right))
      .toBe(true);
    expect(Math.round(menu.getBoundingClientRect().top)).toBe(Math.round(entry.getBoundingClientRect().bottom));
    expect(getComputedStyle(menu).colorScheme).toBe('dark');
  });
});
