import { describe, expect, it, vi } from 'vitest';

import type {
  CardButtonElement,
  CockpitCloseDetail,
  ContextMenuElement,
  MenuItem,
  NavTreeElement,
  NavTreeGroup,
  NavTreeItem,
  NavTreeNavigateDetail,
} from '../../../main/index.js';
import { CockpitElement, TopBarElement } from '../../../main/index.js';

customElements.define('test-cockpit', class extends CockpitElement {});
customElements.define('test-cockpit-top-bar', class extends TopBarElement {});

const navItems: readonly NavTreeItem[] = [
  { id: 'home', label: 'Home', href: '#home', icon: 'url("h.svg")' },
  { id: 'files', label: 'File Center', href: '#files', group: 'Administration', description: 'Storages and files' },
  { id: 'users', label: 'Users', href: '#users', group: 'Administration', folder: 'Access' },
  { id: 'roles', label: 'Roles', href: '#roles', group: 'Administration', folder: 'Access' },
];

const groups: readonly NavTreeGroup[] = [{ name: 'Administration', icon: 'url("g.svg")' }];

// Lets the scheduled render (a microtask) and a `slotchange` happen.
const settle = () => new Promise((resolve) => setTimeout(resolve));

async function mount(set: (cockpit: CockpitElement) => void = () => {}, html = '<main>Page</main>') {
  const cockpit = document.createElement('test-cockpit') as CockpitElement;

  cockpit.headline = 'Back Office';
  cockpit.items = navItems;
  set(cockpit);
  cockpit.innerHTML = html;
  document.body.append(cockpit);
  await settle();

  return cockpit;
}

const all = (cockpit: CockpitElement, selector: string) => [
  ...cockpit.shadowRoot!.querySelectorAll<HTMLElement>(selector),
];

const one = <T extends HTMLElement = HTMLElement>(cockpit: CockpitElement, selector: string) =>
  cockpit.shadowRoot!.querySelector<T>(selector)!;

const texts = (cockpit: CockpitElement, selector: string) => all(cockpit, selector).map((each) => each.textContent);
const cardButtons = (cockpit: CockpitElement) => all(cockpit, '.card') as CardButtonElement[];
const headings = (cockpit: CockpitElement) => cardButtons(cockpit).map((cardButton) => cardButton.heading);
const click = () => new MouseEvent('click', { bubbles: true, cancelable: true, composed: true });

function navigations(cockpit: CockpitElement): NavTreeNavigateDetail[] {
  const details: NavTreeNavigateDetail[] = [];

  cockpit.addEventListener('navigate', (event) => {
    details.push((event as CustomEvent<NavTreeNavigateDetail>).detail);
    event.preventDefault();
  });

  return details;
}

describe('the cockpit', () => {
  it('nav="top" (the default): a top bar with the cockpit\'s data, the app\'s content below it', async () => {
    const user = { name: 'Anna Schmidt' };

    const cockpit = await mount((each) => {
      each.subheadline = 'Acme';
      each.active = 'roles';
      each.groups = groups;
      each.user = user;
    }, '<svg slot="logo"></svg><span slot="end">End</span><main>Page</main>');
    const bar = one<TopBarElement>(cockpit, '.bar');

    expect(one(cockpit, '.frame').dataset.layout).toBe('top');
    expect(bar).toBeInstanceOf(TopBarElement);
    expect([bar.headline, bar.subheadline, bar.active, bar.startHref]).toEqual(['Back Office', 'Acme', 'roles', '']);
    expect(bar.items).toEqual(navItems);
    expect(bar.groups).toEqual(groups);
    expect(bar.user).toBe(user);
    // The app's slots are passed on to the bar.
    expect([...bar.children].map((child) => [child.localName, child.slot])).toEqual([
      ['slot', 'logo'],
      ['slot', 'end'],
      ['slot', 'user-menu-header'],
    ]);
    // The passed-on slot has the default logo: the bar's own fallback does not show behind an assigned slot.
    expect(bar.querySelector('slot[slot="logo"] > .default-logo')).not.toBeNull();
    expect(one<HTMLSlotElement>(cockpit, '.content > slot:not([name])').hidden).toBe(false);
    expect(one(cockpit, '.start')).toBeNull();
  });

  it('nav="side": a sidebar with the brand, the nav tree, the user and the actions', async () => {
    const cockpit = await mount((each) => {
      each.nav = 'side';
      each.active = 'users';
      each.user = { name: 'Anna Schmidt', detail: 'Administrator' };
      each.actions = [{ id: 'bell', label: 'Notifications', icon: 'url("b.svg")' }];
    });
    const tree = one<HTMLElement & { items: unknown; active: string }>(cockpit, '.tree');

    expect(one(cockpit, '.frame').dataset.layout).toBe('side');
    expect(one(cockpit, '.bar')).toBeNull();
    expect(one(cockpit, '.sidebar .title').textContent).toBe('Back Office');
    expect(one(cockpit, '.nav').getAttribute('aria-label')).toBe('Menu');
    expect(tree.items).toEqual(navItems);
    expect(tree.active).toBe('users');
    expect(one(cockpit, '.avatar').shadowRoot?.textContent).toBe('AS');
    expect(texts(cockpit, '.user-name, .user-detail')).toEqual(['Anna Schmidt', 'Administrator']);
    expect(one(cockpit, '.action').getAttribute('aria-label')).toBe('Notifications');

    cockpit.userMenu = [{ label: 'Sign out' }];
    await settle();
    expect(one<HTMLElement & { items: unknown }>(cockpit, '.user').items).toEqual([{ label: 'Sign out' }]);
    expect(texts(cockpit, '.user-header-name, .user-header-detail')).toEqual(['Anna Schmidt', 'Administrator']);
  });

  it('nav: an invalid attribute is "top", an invalid property throws', async () => {
    const cockpit = await mount();

    cockpit.setAttribute('nav', 'bottom');
    expect(cockpit.nav).toBe('top');
    expect(() => {
      cockpit.nav = 'bottom' as 'top';
    }).toThrow(RangeError);
  });

  it('the start page: while no item is active, the items as cards by folder in place of the content', async () => {
    const cockpit = await mount((each) => {
      each.startPage = true;
      each.subheadline = 'Acme';
      each.folders = [{ name: 'Access', group: 'Administration', icon: 'url("a.svg")' }];
    });

    expect(one<HTMLSlotElement>(cockpit, '.content > slot:not([name])').hidden).toBe(true);
    expect(one(cockpit, '.start-title').textContent).toBe('Back Office');
    expect(one(cockpit, '.start-subtitle').textContent).toBe('Acme');
    expect(texts(cockpit, '.start-heading')).toEqual(['Administration', 'Access']);
    expect(all(cockpit, '.start-heading .icon')).toHaveLength(1);
    expect(headings(cockpit)).toEqual(['Home', 'File Center', 'Users', 'Roles']);
    // This package's card buttons, without an `href`: buttons, not links (no URL in the browser's status line), and the
    // cockpit's own `navigate`.
    expect(one(cockpit, '.card').shadowRoot!.querySelector('button')).not.toBeNull();
    expect(cardButtons(cockpit).map((cardButton) => cardButton.href)).toEqual(['', '', '', '']);
    expect(one(cockpit, '.card .icon').style.maskImage).toContain('h.svg');
    expect(cardButtons(cockpit).map((cardButton) => cardButton.querySelector('[slot="icon"]') !== null)).toEqual([
      true,
      false,
      false,
      false,
    ]);
    expect(cardButtons(cockpit).map((cardButton) => cardButton.description)).toEqual([
      '',
      'Storages and files',
      '',
      '',
    ]);
    expect(one<TopBarElement>(cockpit, '.bar').items[0]).toMatchObject({ id: '', href: '#' });

    cockpit.active = 'users';
    await settle();
    expect(one(cockpit, '.start')).toBeNull();
    expect(one<HTMLSlotElement>(cockpit, '.content > slot:not([name])').hidden).toBe(false);
  });

  it('the slot `start-page`: the app\'s own start page in place of the cards, shown like them', async () => {
    const cockpit = await mount((each) => {
      each.startPage = true;
    }, '<main>Page</main><section slot="start-page">Welcome</section>');

    const slot = () => one<HTMLSlotElement>(cockpit, 'slot[name="start-page"]');

    expect(one(cockpit, '.start')).toBeNull();
    expect(slot().hidden).toBe(false);
    expect(one<HTMLSlotElement>(cockpit, '.content > slot:not([name])').hidden).toBe(true);
    // The navigation's first entry still leads to it.
    expect(one<TopBarElement>(cockpit, '.bar').items[0]).toMatchObject({ id: '', href: '#' });

    cockpit.active = 'users';
    await settle();
    expect(slot().hidden).toBe(true);

    // Without it, the cards again.
    cockpit.active = '';
    cockpit.querySelector('[slot="start-page"]')!.remove();
    slot().dispatchEvent(new Event('slotchange'));
    await settle();
    expect(one(cockpit, '.start')).not.toBeNull();
  });

  it('the start page\'s filter: every word, in the label, the description, the group or the folder', async () => {
    const cockpit = await mount((each) => {
      each.startPage = true;
    });
    const filter = one<HTMLElement & { value: string }>(cockpit, '.start-filter');

    const type = (text: string) => {
      filter.value = text;
      filter.dispatchEvent(new Event('input', { bubbles: true }));
    };

    type('access ro');
    expect(headings(cockpit)).toEqual(['Roles']);
    expect(texts(cockpit, '.start-heading')).toEqual(['Access']);

    type('storages');
    expect(headings(cockpit)).toEqual(['File Center']);

    type('nothing');
    expect(all(cockpit, '.card')).toHaveLength(0);
    expect(one(cockpit, '.start-empty').textContent).toBe('Nothing matches your search.');

    filter.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(all(cockpit, '.card')).toHaveLength(4);
    expect(filter.value).toBe('');
  });

  it('navigate: a card, and Enter in the filter (the first card)', async () => {
    const cockpit = await mount((each) => {
      each.startPage = true;
      each.startHref = '#start';
    });
    const details = navigations(cockpit);

    all(cockpit, '.card')[1]!.click();

    one(cockpit, '.start-filter').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    );

    expect(details).toEqual([
      { id: 'files', href: '#files' },
      { id: 'home', href: '#home' },
    ]);
  });

  it('the start page has the navigation\'s first entry, the current one while no item is active', async () => {
    const cockpit = await mount((each) => {
      each.startPage = true;
      each.startHref = '#start';
    });
    const bar = one<TopBarElement>(cockpit, '.bar');
    const start = { id: '', label: 'Home', href: '#start' };

    expect(bar.items[0]).toMatchObject(start);
    expect(bar.items.slice(1)).toEqual(navItems);
    // The cards are the app's items only.
    expect(all(cockpit, '.card')).toHaveLength(navItems.length);

    const entry = bar.shadowRoot!.querySelector<HTMLElement>('[aria-current="page"]')!;
    const details = navigations(cockpit);

    expect(entry.textContent).toContain('Home');

    entry.dispatchEvent(click());

    expect(details).toEqual([{ id: '', href: '#start' }]);

    // Unchanged data: the same items, so the bar is given nothing new.
    const items = bar.items;

    cockpit.active = 'roles';
    await settle();

    expect(bar.items).toBe(items);
    expect(bar.shadowRoot!.querySelector('[aria-current="page"]')?.textContent ?? '').not.toContain('Home');

    cockpit.nav = 'side';
    await settle();

    expect(one<NavTreeElement>(cockpit, '.tree').items[0]).toMatchObject(start);

    // The app's own name and icon of the entry, in place of "Home" and the house.
    const house = one<NavTreeElement>(cockpit, '.tree').items[0]!.icon;

    cockpit.setAttribute('start-label', 'Dashboard');
    cockpit.startIcon = 'url("d.svg")';
    await settle();
    expect(one<NavTreeElement>(cockpit, '.tree').items[0]).toEqual({
      ...start,
      label: 'Dashboard',
      icon: 'url("d.svg")',
    });

    cockpit.startLabel = '';
    cockpit.removeAttribute('start-icon');
    await settle();
    expect(one<NavTreeElement>(cockpit, '.tree').items[0]).toEqual({ ...start, icon: house });

    cockpit.startPage = false;
    await settle();

    expect(one<NavTreeElement>(cockpit, '.tree').items).toBe(navItems);
  });

  it('the brand is no button, also with a start page: the navigation\'s first entry leads there', async () => {
    const cockpit = await mount((each) => {
      each.startPage = true;
    });

    expect(one<TopBarElement>(cockpit, '.bar').startHref).toBe('');
    expect(one<TopBarElement>(cockpit, '.bar').shadowRoot!.querySelector('.brand')!.localName).toBe('div');

    cockpit.nav = 'side';
    await settle();

    expect(one(cockpit, '.brand button')).toBeNull();
    expect(one(cockpit, '.brand .title').textContent).toBe('Back Office');
  });
});

describe('the cockpit\'s taskbar', () => {
  it('no taskbar without open items; with them, a task per open item in the order of `open`', async () => {
    const cockpit = await mount();

    expect(one(cockpit, '.taskbar')).toBeNull();

    cockpit.open = ['users', 'gone', 'home'];
    cockpit.active = 'home';
    await settle();

    const bar = one(cockpit, '.taskbar');

    expect(bar.getAttribute('role')).toBe('toolbar');
    expect(bar.getAttribute('aria-label')).toBe('Open pages');
    // An id of no item is not shown.
    expect(texts(cockpit, '.task-label')).toEqual(['Users', 'Home']);
    // Buttons, not links: no URL in the browser's status line.
    expect(all(cockpit, '.task-button').map((each) => each.localName)).toEqual(['button', 'button']);
    // The icon, else the label's initials.
    expect(texts(cockpit, '.task-initials')).toEqual(['US']);
    expect(all(cockpit, '.task-icon')).toHaveLength(1);
    expect(all(cockpit, '.task-close').map((each) => each.getAttribute('aria-label'))).toEqual([
      'Close Users',
      'Close Home',
    ]);
  });

  it('the active task is marked and has the tab stop, else the first task', async () => {
    const cockpit = await mount((each) => {
      each.open = ['users', 'home'];
      each.active = 'home';
    });

    const links = () => all(cockpit, '.task-button');

    expect(all(cockpit, '.task').map((each) => each.hasAttribute('data-active'))).toEqual([false, true]);
    expect(links().map((each) => each.getAttribute('aria-current'))).toEqual([null, 'page']);
    expect(links().map((each) => each.getAttribute('tabindex'))).toEqual(['-1', '0']);

    cockpit.active = 'files';
    await settle();
    expect(links().map((each) => each.getAttribute('tabindex'))).toEqual(['0', '-1']);
  });

  it('a click on a task fires navigate; the close button, Delete and a middle click fire close', async () => {
    const cockpit = await mount((each) => {
      each.open = ['users', 'home'];
      each.active = 'home';
    });
    const details = navigations(cockpit);
    const closed: string[] = [];

    cockpit.addEventListener('close', (event) => {
      closed.push((event as CustomEvent<CockpitCloseDetail>).detail.id);
    });

    const [users, home] = all(cockpit, '.task-button');

    users!.dispatchEvent(click());
    expect(details).toEqual([{ id: 'users', href: '#users' }]);

    all(cockpit, '.task-close')[0]!.click();
    home!.focus();
    home!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true }));
    users!.dispatchEvent(new MouseEvent('auxclick', { button: 1, bubbles: true, cancelable: true }));

    expect(closed).toEqual(['users', 'home', 'users']);
    // The cockpit closes nothing itself.
    expect(cockpit.open).toEqual(['users', 'home']);
  });

  it('Left, Right, Home and End move the focus between the tasks', async () => {
    const cockpit = await mount((each) => {
      each.open = ['users', 'home', 'files'];
      each.active = 'users';
    });
    const links = all(cockpit, '.task-button');
    const focused = () => links.indexOf(cockpit.shadowRoot!.activeElement as HTMLElement);

    const press = (key: string) =>
      cockpit.shadowRoot!.activeElement!.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      );

    links[0]!.focus();
    press('ArrowRight');
    expect(focused()).toBe(1);
    press('End');
    expect(focused()).toBe(2);
    press('ArrowRight');
    expect(focused()).toBe(2);
    press('ArrowLeft');
    expect(focused()).toBe(1);
    press('Home');
    expect(focused()).toBe(0);
  });

  it('a task closed from inside the taskbar: the focus goes to the task with the tab stop', async () => {
    const cockpit = await mount((each) => {
      each.open = ['users', 'home'];
      each.active = 'home';
    });

    cockpit.addEventListener('close', (event) => {
      const { id } = (event as CustomEvent<CockpitCloseDetail>).detail;

      cockpit.open = cockpit.open.filter((each) => each !== id);
      cockpit.active = 'users';
    });

    const home = all(cockpit, '.task-button')[1]!;

    home.focus();
    home.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true }));
    await settle();

    expect(texts(cockpit, '.task-label')).toEqual(['Users']);
    expect(cockpit.shadowRoot!.activeElement).toBe(one(cockpit, '.task-button'));
  });

  it('a task has a context menu: Close, Close others, Close to the right, Close all; the active task is closed last', async () => {
    const cockpit = await mount((each) => {
      each.open = ['users', 'home', 'files'];
      each.active = 'users';
    });
    const closed: string[] = [];

    cockpit.addEventListener('close', (event) => closed.push((event as CustomEvent<CockpitCloseDetail>).detail.id));

    const menus = () =>
      all(cockpit, '.task').map((task) => (task.parentElement as ContextMenuElement).items as readonly MenuItem[]);
    const labels = () => menus().map((menu) => menu.map((item) => item.label));
    const choose = (task: number, label: string) => menus()[task]!.find((item) => item.label === label)!.onSelect!();

    // An entry that would close nothing more than "Close" is left out.
    expect(labels()).toEqual([
      ['Close', 'Close others', 'Close to the right', 'Close all'],
      ['Close', 'Close others', 'Close to the right', 'Close all'],
      ['Close', 'Close others', 'Close all'],
    ]);
    expect(menus()[0]!.every((item) => String(item.icon).startsWith('url('))).toBe(true);

    choose(1, 'Close');
    choose(1, 'Close others');
    choose(0, 'Close to the right');
    choose(1, 'Close all');
    expect(closed).toEqual(['home', 'files', 'users', 'home', 'files', 'home', 'files', 'users']);

    cockpit.open = ['home'];
    await settle();
    expect(labels()).toEqual([['Close']]);
  });

  it('a page that is no item: a task while open, the current one while it is active', async () => {
    const cockpit = await mount((each) => {
      each.pages = [{ id: 'settings', label: 'Settings', href: '/settings' }];
      each.open = ['users', 'settings'];
      each.active = 'settings';
    });
    const closed = vi.fn();

    cockpit.addEventListener('close', (event) => closed(event.detail.id));

    expect(texts(cockpit, '.task-label')).toEqual(['Users', 'Settings']);
    expect(one(cockpit, '.task-button[data-id="settings"]').getAttribute('aria-current')).toBe('page');

    one<HTMLElement>(cockpit, '.task:has([data-id="settings"]) .task-close').click();

    expect(closed).toHaveBeenCalledWith('settings');
  });

  it('nav="side": the open items are marked in the nav tree', async () => {
    const cockpit = await mount((each) => {
      each.nav = 'side';
      each.open = ['users'];
    });

    expect(one<NavTreeElement>(cockpit, '.tree').marked).toEqual(['users']);
  });
});

describe('the top bar\'s start button', () => {
  it('the brand is a button only with startHref: navigate, and opened by script when nobody cancels it', async () => {
    const bar = document.createElement('test-cockpit-top-bar') as TopBarElement;

    bar.headline = 'Back Office';
    document.body.append(bar);
    await settle();
    expect(bar.shadowRoot!.querySelector('.brand')!.localName).toBe('div');

    bar.startHref = '#start';
    await settle();

    const brand = bar.shadowRoot!.querySelector<HTMLElement>('.brand')!;
    const details: NavTreeNavigateDetail[] = [];

    bar.addEventListener('navigate', (event) => details.push((event as CustomEvent<NavTreeNavigateDetail>).detail));

    // A button, not a link: no URL in the browser's status line.
    expect([brand.localName, brand.hasAttribute('href')]).toEqual(['button', false]);

    brand.click();
    expect(details).toEqual([{ id: '', href: '#start' }]);
    expect(location.hash).toBe('#start');

    bar.addEventListener('navigate', (event) => event.preventDefault());
    bar.startHref = '#other';
    await settle();
    bar.shadowRoot!.querySelector<HTMLElement>('.brand')!.click();
    expect(location.hash).toBe('#start');
  });
});
