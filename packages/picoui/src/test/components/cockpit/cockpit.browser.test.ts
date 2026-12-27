import { describe, expect, it } from 'vitest';

import type { MenuEntry, MenuItem, MenuSection, NavTreeItem } from '../../../main/index.js';
import { CockpitElement } from '../../../main/index.js';

customElements.define('test-browser-cockpit', class extends CockpitElement {});

const items: readonly NavTreeItem[] = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'users', label: 'Users', href: '#users', group: 'Administration' },
];

const wait = (ms = 100) => new Promise((resolve) => setTimeout(resolve, ms));

async function mount(width: string, set: (cockpit: CockpitElement) => void = () => {}): Promise<CockpitElement> {
  const cockpit = document.createElement('test-browser-cockpit') as CockpitElement;

  cockpit.style.cssText = `display: block; width: ${width}; height: 30rem`;
  cockpit.headline = 'Back Office';
  cockpit.items = items;
  set(cockpit);
  cockpit.innerHTML = '<main style="height: 80rem">Page</main>';
  document.body.replaceChildren(cockpit);
  await wait();

  return cockpit;
}

const one = <T extends HTMLElement = HTMLElement>(cockpit: CockpitElement, selector: string) =>
  cockpit.shadowRoot!.querySelector<T>(selector)!;

describe('the cockpit in the browser', () => {
  it('fills its container; only the content scrolls', async () => {
    const cockpit = await mount('60rem', (each) => {
      each.nav = 'side';
    });
    const content = one(cockpit, '.content');

    expect(one(cockpit, '.frame').dataset.layout).toBe('side');
    expect(Math.round(one(cockpit, '.sidebar').getBoundingClientRect().height)).toBe(480);
    expect(content.scrollHeight).toBeGreaterThan(content.clientHeight);
    expect(getComputedStyle(one(cockpit, '.sidebar')).colorScheme).toBe('dark');
  });

  it.each(
    [
      ['the bar', '60rem', 'top'],
      ['the sidebar', '60rem', 'side'],
      ['the head line', '24rem', 'top'],
    ] as const,
  )('the user\'s menu in %s has the user on top, or the app\'s own content', async (_place, width, nav) => {
    const cockpit = await mount(width, (each) => {
      each.nav = nav;
      each.user = { name: 'Anna Schmidt', detail: 'Administrator', pinned: true };
      each.userMenu = [{ label: 'Sign out' }];
    });
    const place = cockpit.shadowRoot!.querySelector('.bar')?.shadowRoot ?? cockpit.shadowRoot!;

    place.querySelector('.user, .pinned-user')!.shadowRoot!.querySelector('button')!.click();
    await wait();

    // In the bar the cockpit's own: passed on into the bar's slot.
    const name = one(cockpit, '.user-header-name');

    expect(name.getBoundingClientRect().width).toBeGreaterThan(0);

    const own = document.createElement('b');

    own.slot = 'user-menu-header';
    own.textContent = 'Anna';
    cockpit.append(own);
    await wait();
    expect(own.getBoundingClientRect().width).toBeGreaterThan(0);
    expect(name.getBoundingClientRect().width).toBe(0);
  });

  it('the start page: its cards are card buttons of one height; Down in the filter goes to the first one', async () => {
    const cockpit = await mount('60rem', (each) => {
      each.startPage = true;
      each.items = [
        { id: 'home', label: 'Home', href: '#home', description: 'What happens today, and what is next for you.' },
        { id: 'users', label: 'Users', href: '#users' },
      ];
    });
    const cards = [...cockpit.shadowRoot!.querySelectorAll<HTMLElement>('.card')];
    const [first, second] = cards.map((card) => card.shadowRoot!.querySelector('button')!.getBoundingClientRect());

    expect(cards).toHaveLength(2);
    expect(first!.height).toBeGreaterThan(40);
    expect(second!.height).toBe(first!.height);

    const filter = one(cockpit, '.start-filter');

    filter.focus();
    filter.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));

    expect(cockpit.shadowRoot!.activeElement).toBe(cards[0]);
    expect(cards[0]!.shadowRoot!.activeElement?.localName).toBe('button');
  });

  it('narrow: what is pinned is in the head line, and not in the drawer', async () => {
    const chosen: string[] = [];

    const cockpit = await mount('24rem', (each) => {
      each.groups = [{ name: 'Administration', pinned: true }];
      each.actions = [
        { id: 'help', label: 'Help', icon: 'none', pinned: true },
        { id: 'settings', label: 'Settings', icon: 'none' },
      ];
      each.user = { name: 'Anna Schmidt', pinned: true };
      each.userMenu = [{ label: 'Sign out' }];
    });

    cockpit.addEventListener('navigate', (event) => {
      event.preventDefault();
      chosen.push((event as CustomEvent<{ id: string }>).detail.id);
    });

    // Each in this package's tooltip, with its name.
    const tooltips = [...one(cockpit, '.head-pinned').children] as (HTMLElement & { text: string })[];
    const pinned = tooltips.map((each) => each.firstElementChild) as (HTMLElement & { items?: readonly MenuEntry[] })[];

    expect(tooltips.map((each) => each.text)).toEqual(['Administration', 'Help', 'Anna Schmidt']);

    expect(pinned.map((each) => each.getAttribute('aria-label'))).toEqual([
      'Administration',
      'Help',
      'Account: Anna Schmidt',
    ]);
    expect(pinned[0]!.textContent).toBe('AD');

    const [section] = pinned[0]!.items as readonly MenuSection[];

    expect(section!.items.map((item) => item.label)).toEqual(['Users']);
    (section!.items[0] as MenuItem).onSelect!();
    expect(chosen).toEqual(['users']);

    one(cockpit, '.head .icon-button').click();
    await wait();

    const foot = one(cockpit, '.drawer .sidebar-foot');

    expect(foot.querySelector('.user')).toBeNull();
    expect([...foot.querySelectorAll('.action')].map((action) => action.getAttribute('aria-label'))).toEqual([
      'Settings',
    ]);

    // Wide again: everything in the sidebar.
    cockpit.style.width = '60rem';
    cockpit.nav = 'side';
    await wait();
    expect(cockpit.shadowRoot!.querySelector('.head-pinned')).toBeNull();
    expect(one(cockpit, '.sidebar-foot .user')).not.toBeNull();
    expect(cockpit.shadowRoot!.querySelectorAll('.sidebar-foot .action')).toHaveLength(2);
  });

  it('narrow: a head line, and the navigation as a modal drawer that a choice closes', async () => {
    const cockpit = await mount('24rem', (each) => {
      each.nav = 'side';
    });

    cockpit.addEventListener('navigate', (event) => event.preventDefault());

    const drawer = one<HTMLDialogElement>(cockpit, '.drawer');

    expect(one(cockpit, '.frame').dataset.layout).toBe('narrow');
    expect(one(cockpit, '.head-title').textContent).toBe('Back Office');
    expect(drawer.open).toBe(false);

    one(cockpit, '.head .icon-button').click();
    await wait();
    expect(drawer.open).toBe(true);
    expect(drawer.matches(':modal')).toBe(true);

    const tree = one(cockpit, '.drawer .tree');

    [...tree.shadowRoot!.querySelectorAll<HTMLElement>('.item')].find((item) => item.textContent === 'Users')!.click();
    await wait();
    expect(drawer.open).toBe(false);

    // Escape closes it too.
    one(cockpit, '.head .icon-button').click();
    await wait();
    drawer.dispatchEvent(new Event('cancel'));
    drawer.close();
    await wait();
    expect(one(cockpit, '.head .icon-button').getAttribute('aria-expanded')).toBe('false');

    cockpit.style.width = '60rem';
    await wait();
    expect(one(cockpit, '.frame').dataset.layout).toBe('side');
    expect(one(cockpit, '.drawer')).toBeNull();
  });
});
