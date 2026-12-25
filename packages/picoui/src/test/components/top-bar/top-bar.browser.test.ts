import { describe, expect, it } from 'vitest';

import type { NavTreeItem } from '../../../main/index.js';
import { AppRootElement, TopBarElement } from '../../../main/index.js';
import { createFluentTheme, createMantineTheme, createTheme } from '../../../main/themes/index.js';

customElements.define('test-browser-top-bar-root', class extends AppRootElement {});
customElements.define('test-browser-top-bar', class extends TopBarElement {});

const items: readonly NavTreeItem[] = [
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
  bar.items = items;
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
    expect(hidden.length).toBeLessThan(items.length);
    expect(hidden.every((entry) => getComputedStyle(entry).visibility === 'hidden' && entry.inert)).toBe(true);
    expect(more.items).toHaveLength(hidden.length);
    expect(more.items.at(-1)!.label).toBe('Administration');

    bar.style.width = '120rem';
    await frames();
    expect(all(bar, '.entry-list > li[data-overflowing]')).toHaveLength(0);
    expect(bar.shadowRoot!.querySelector('.more')).toBeNull();
  });

  it('shows the entries\' icons only in a line of at most four entries without a menu', async () => {
    const bar = await mount('120rem');
    const withIcons = items.map((item) => ({ ...item, icon: 'url(icon.svg)' }));
    const shown = () => all(bar, '.tab .icon').filter((icon) => icon.checkVisibility()).length;

    bar.items = withIcons.slice(0, 4);

    expect(shown()).toBe(4);

    // A fifth entry.
    bar.items = withIcons.slice(0, 5);

    expect(all(bar, '.tab .icon')).toHaveLength(5);
    expect(shown()).toBe(0);

    // An entry with a menu: the group "Administration".
    bar.items = [...withIcons.slice(0, 2), withIcons.at(-1)!];

    expect(all(bar, '.tab .icon')).toHaveLength(2);
    expect(shown()).toBe(0);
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

  it.each([
    ['the default theme', createTheme()],
    ['Fluent UI\'s', createFluentTheme()],
    ['Mantine\'s', createMantineTheme()],
    ['larger texts', createTheme({ fontSize: '19px', smallFontSize: '15px', largeFontSize: '21px' })],
  ])('the menus of the actions and the user touch the bar, in %s', async (_name, theme) => {
    const bar = await mount('60rem');
    const root = document.createElement('test-browser-top-bar-root') as AppRootElement;

    root.theme = theme;
    root.append(bar);
    document.body.replaceChildren(root);
    bar.actions = [{ id: 'more', label: 'Settings', icon: 'none', menu: [{ label: 'Look' }] }];
    bar.user = { name: 'Ada Lovelace' };
    bar.userMenu = [{ label: 'Sign out' }];
    await frames();

    const line = bar.shadowRoot!.querySelector('.line')!.getBoundingClientRect();

    for (const selector of ['.action', '.user']) {
      const button = bar.shadowRoot!.querySelector<HTMLElement>(selector)!;

      button.shadowRoot!.querySelector('button')!.click();
      await frames();

      const menu = button.shadowRoot!.querySelector('[data-menu-popup]:popover-open')!;

      expect(Math.abs(menu.getBoundingClientRect().top - line.bottom), selector).toBeLessThan(0.1);
      button.shadowRoot!.querySelector('button')!.click();
      await frames();
    }
  });

  it('the user\'s menu has the user on top: the avatar, the name, the detail below it; or the app\'s own', async () => {
    const bar = await mount('60rem');

    bar.user = { name: 'Ada Lovelace', detail: 'ada@example.com' };
    bar.userMenu = [{ label: 'Sign out' }];
    await frames();

    const button = bar.shadowRoot!.querySelector<HTMLElement>('.user')!;

    button.shadowRoot!.querySelector('button')!.click();
    await frames();

    const boxOf = (element: Element) => element.getBoundingClientRect();
    const item = boxOf(button.shadowRoot!.querySelector(':popover-open [role="menuitem"]')!);
    const [avatar] = all(bar, '.user-header .avatar').map(boxOf);
    const [name] = all(bar, '.user-header-name').map(boxOf);
    const [detail] = all(bar, '.user-header-detail').map(boxOf);

    expect(avatar!.width).toBeGreaterThan(0);
    expect(name!.left).toBeGreaterThan(avatar!.right);
    expect(detail!.top).toBeGreaterThanOrEqual(name!.bottom);
    expect(item.top).toBeGreaterThan(detail!.bottom);

    // A click on it chooses nothing and closes nothing.
    all(bar, '.user-header')[0]!.click();
    await frames();
    expect(button.shadowRoot!.querySelector(':popover-open')).not.toBeNull();

    const own = document.createElement('b');

    own.slot = 'user-menu-header';
    own.textContent = 'Ada';
    bar.append(own);
    await frames();
    expect(boxOf(own).width).toBeGreaterThan(0);
    expect(boxOf(all(bar, '.user-header-name')[0]!).width).toBe(0);
  });
});
