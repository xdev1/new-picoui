import { describe, expect, it, vi } from 'vitest';

import type {
  AppRootElement as AppRootType,
  NavTreeItem,
  NavTreeNavigateDetail,
  TooltipElement,
} from '../../../main/index.js';
import { AppRootElement, TopBarElement } from '../../../main/index.js';

customElements.define('test-top-bar', class extends TopBarElement {});
customElements.define('test-top-bar-provider', class extends AppRootElement {});

const items: readonly NavTreeItem[] = [
  { id: 'home', label: 'Home', href: '#home', description: 'The start page', icon: 'url("h.svg")' },
  { id: 'files', label: 'Files', href: '#files', group: 'Administration', description: 'Storages and files' },
  { id: 'users', label: 'Users', href: '#users', group: 'Administration', folder: 'Access' },
  {
    id: 'roles',
    label: 'Roles',
    href: '#roles',
    group: 'Administration',
    folder: 'Access',
    badge: { text: '2', tone: 'danger' },
  },
  { id: 'reports', label: 'Reports', href: '#reports', group: 'Reports' },
  { id: 'archive', label: 'Archive', href: '#archive', folder: 'Old' },
];

// Lets the scheduled render (a microtask) and a `slotchange` happen.
const settle = () => new Promise((resolve) => setTimeout(resolve));

async function mount(set: (bar: TopBarElement) => void = () => {}, html = ''): Promise<TopBarElement> {
  const bar = document.createElement('test-top-bar') as TopBarElement;

  bar.items = items;
  set(bar);
  bar.innerHTML = html;
  document.body.append(bar);
  await settle();

  return bar;
}

const all = (bar: TopBarElement, selector: string) => [...bar.shadowRoot!.querySelectorAll<HTMLElement>(selector)];
const one = (bar: TopBarElement, selector: string) => bar.shadowRoot!.querySelector<HTMLElement>(selector)!;
const texts = (bar: TopBarElement, selector: string) => all(bar, selector).map((each) => each.textContent);
// The mask of an entry's own icon.
const iconOf = (tab: HTMLElement) =>
  [...tab.children].find((child): child is HTMLElement => child.classList.contains('icon'))?.style.maskImage;

const entry = (bar: TopBarElement, label: string) => all(bar, '.tab').find((tab) => tab.textContent === label)!;

const key = (target: HTMLElement, name: string) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, composed: true, cancelable: true }));

// The text of this package's tooltip around an element (`''`: no tooltip around it).
function tooltipOf(element: Element): string {
  const parent = element.parentElement;

  return parent !== null && /^internal-.+-tooltip-\d+$/.test(parent.localName) ? (parent as TooltipElement).text : '';
}

describe('the top bar', () => {
  it('the line: the items without a group as buttons, their folders and the groups as menu entries', async () => {
    const bar = await mount();

    expect(texts(bar, '.tab')).toEqual(['Home', 'Old', 'Administration', 'Reports']);
    // A button, not a link: no URL in the browser's status line.
    expect([entry(bar, 'Home').localName, entry(bar, 'Home').hasAttribute('href')]).toEqual(['button', false]);
    // This package's tooltip around the entry, no `title`.
    expect([tooltipOf(entry(bar, 'Home')), entry(bar, 'Home').title]).toEqual(['The start page', '']);
    expect(entry(bar, 'Home').getAttribute('aria-description')).toBe('The start page');
    expect(entry(bar, 'Home').querySelector<HTMLElement>('.icon')!.style.maskImage).toContain('h.svg');
    expect(entry(bar, 'Administration').getAttribute('aria-expanded')).toBe('false');
    expect(all(bar, '.tab').map((tab) => iconOf(tab) !== undefined)).toEqual([true, false, false, false]);
  });

  it('shows a subfolder\'s items in its folder: one level of folders', async () => {
    const bar = await mount((each) => {
      each.items = [...items, { id: 'old-2025', label: '2025', href: '#2025', folder: 'Years' }];
      each.folders = [{ name: 'Years', folder: 'Old' }];
    });

    expect(texts(bar, '.tab')).toEqual(['Home', 'Old', 'Administration', 'Reports']);
  });

  it('has the folders of a section together below its heading, after those without one', async () => {
    const itemOf = (folder: string): NavTreeItem => ({
      id: folder,
      label: `In ${folder}`,
      href: `#${folder}`,
      group: 'Admin',
      folder,
    });

    const bar = await mount((each) => {
      each.items = ['Charts', 'Access', 'Partners', 'Files', 'PDF'].map(itemOf);
      each.folders = [
        { name: 'Charts', group: 'Admin', section: 'Add-ons' },
        { name: 'PDF', group: 'Admin', section: 'Add-ons' },
        { name: 'Partners', group: 'Admin', section: 'Links' },
        // Another group's.
        { name: 'Files', group: 'Other', section: 'Add-ons' },
      ];
    });

    entry(bar, 'Admin').click();
    await settle();

    expect([...one(bar, '.pane-tabs').children].map((each) => each.textContent)).toEqual([
      'Access',
      'Files',
      'Add-ons',
      'Charts',
      'PDF',
      'Links',
      'Partners',
    ]);
    // A tablist has only tabs: the heading is hidden, the tab says its section.
    expect(all(bar, '.pane-section').map((each) => each.ariaHidden)).toEqual(['true', 'true']);
    expect(all(bar, '.pane-tab').map((tab) => tab.getAttribute('aria-description')))
      .toEqual([null, null, 'Add-ons', 'Add-ons', 'Links']);

    // The keys pass the headings.
    all(bar, '.pane-tab')[1]!.focus();
    key(all(bar, '.pane-tab')[1]!, 'ArrowDown');
    await settle();
    expect(one(bar, '.pane-tab[aria-selected="true"]').textContent).toBe('Charts');
  });

  it('a menu entry has an icon: a group\'s from groups, a folder\'s from folders', async () => {
    const bar = await mount((each) => {
      each.groups = [{ name: 'Administration', icon: 'url("g.svg")' }, { name: 'Unknown', icon: 'url("u.svg")' }];
      each.folders = [{ name: 'Old', icon: 'url("o.svg")' }];
    });

    expect(iconOf(entry(bar, 'Administration'))).toContain('g.svg');
    expect(iconOf(entry(bar, 'Old'))).toContain('o.svg');
    expect(iconOf(entry(bar, 'Reports'))).toBeUndefined();
    expect(texts(bar, '.tab')).toEqual(['Home', 'Old', 'Administration', 'Reports']);
    expect(one(bar, '.entries').getAttribute('aria-label')).toBe('Menu');
    expect(one(bar, '[data-pane-menu]')).toBeNull();
  });

  it('the brand only with a headline, with the default logo as the fallback of the slot `logo`', async () => {
    const bar = await mount();

    expect(one(bar, '.brand').hidden).toBe(true);

    bar.headline = 'Back Office';
    bar.subheadline = 'Acme';
    await settle();
    expect(one(bar, '.brand').hidden).toBe(false);
    expect(one(bar, '.title').textContent).toBe('Back Office');
    expect(one(bar, '.subtitle').textContent).toBe('Acme');
    expect(one(bar, '.logo').hidden).toBe(false);
    expect(one(bar, '.logo slot[name="logo"] > .default-logo')).not.toBeNull();
  });

  it('marks the active item, and the entry of the group that has it', async () => {
    const bar = await mount((each) => {
      each.active = 'home';
    });

    expect(entry(bar, 'Home').getAttribute('aria-current')).toBe('page');
    expect(entry(bar, 'Administration').hasAttribute('aria-current')).toBe(false);

    bar.active = 'roles';
    await settle();
    expect(entry(bar, 'Home').hasAttribute('aria-current')).toBe(false);
    expect(entry(bar, 'Administration').getAttribute('aria-current')).toBe('true');
  });

  it('a group opens a two-pane menu: "General" and its folders, the active item\'s pane shown', async () => {
    const bar = await mount((each) => {
      each.active = 'roles';
      each.folders = [{ name: 'Access', group: 'Administration', icon: 'url("a.svg")' }];
    });

    entry(bar, 'Administration').click();
    expect(entry(bar, 'Administration').getAttribute('aria-expanded')).toBe('true');
    expect(one(bar, '[data-pane-menu]').getAttribute('aria-label')).toBe('Administration');
    expect(one(bar, '[data-pane-menu]').hasAttribute('data-popover-open')).toBe(true);
    expect(texts(bar, '.pane-tab-label')).toEqual(['General', 'Access']);
    expect(all(bar, '.pane-tab').map((tab) => tab.getAttribute('aria-selected'))).toEqual(['false', 'true']);
    expect(all(bar, '.pane-tab')[1]!.querySelector<HTMLElement>('.icon')!.style.maskImage).toContain('a.svg');
    expect(texts(bar, '.pane[data-shown] .pane-item-label')).toEqual(['Users', 'Roles']);
    expect(one(bar, '.pane[data-shown] [aria-current="page"] .pane-item-label').textContent).toBe('Roles');
    expect(one(bar, '.pane[data-shown] [aria-current="page"]').localName).toBe('button');
    expect(one(bar, '.pane[data-shown] .badge').textContent).toBe('2');
    expect(one(bar, '.pane:not([data-shown])').hasAttribute('inert')).toBe(true);

    all(bar, '.pane-tab')[0]!.click();
    expect(texts(bar, '.pane[data-shown] .pane-item-label')).toEqual(['Files']);
    expect(one(bar, '.pane[data-shown] .pane-item-description').textContent).toBe('Storages and files');

    entry(bar, 'Administration').click();
    expect(one(bar, '[data-pane-menu]')).toBeNull();
  });

  it('a menu of one pane has no folders on the left; a folder\'s menu no heading of its own name', async () => {
    const bar = await mount();

    entry(bar, 'Reports').click();
    expect(all(bar, '.pane-tab')).toHaveLength(0);
    expect(all(bar, '.pane-heading')).toHaveLength(0);
    expect(texts(bar, '.pane-item-label')).toEqual(['Reports']);

    entry(bar, 'Old').click();
    expect(texts(bar, '.pane-item-label')).toEqual(['Archive']);
    expect(all(bar, '.pane-heading')).toHaveLength(0);
  });

  it('an item\'s action: a button beside the item in a menu, which keeps the menu open; none in the line', async () => {
    const onSelect = vi.fn();
    const navigate = vi.fn((event: Event) => event.preventDefault());
    const action = { icon: 'url("p.svg")', label: 'Pin', pressed: false, onSelect };

    const bar = await mount((each) => {
      each.items = [
        { id: 'home', label: 'Home', href: '#home', action },
        { id: 'reports', label: 'Reports', href: '#reports', group: 'Reports', action },
        { id: 'sales', label: 'Sales', href: '#sales', group: 'Reports' },
      ];
    });

    bar.addEventListener('navigate', navigate);
    expect(all(bar, '.item-action')).toHaveLength(0);

    all(bar, '.tab')[1]!.click();
    await settle();

    const buttons = all(bar, '.item-action');

    expect(buttons).toHaveLength(1);
    expect(buttons[0]!.getAttribute('aria-label')).toBe('Pin');
    expect(buttons[0]!.getAttribute('aria-pressed')).toBe('false');
    expect(buttons[0]!.closest('.pane-item')).toBeNull();
    expect(buttons[0]!.closest('li')!.querySelector('.pane-item-label')!.textContent).toBe('Reports');

    buttons[0]!.click();
    await settle();
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
    expect(all(bar, '.pane-item')).toHaveLength(2);
  });

  it('a click on an item fires navigate and closes the menu; one that nobody canceled is opened by script', async () => {
    const bar = await mount();
    const details: NavTreeNavigateDetail[] = [];

    bar.addEventListener('navigate', (event) => details.push((event as CustomEvent<NavTreeNavigateDetail>).detail));

    entry(bar, 'Home').click();
    expect(location.hash).toBe('#home');

    // A router cancels it and navigates itself.
    bar.addEventListener('navigate', (event) => event.preventDefault());
    entry(bar, 'Reports').click();
    one(bar, '.pane-item').click();
    expect(details).toEqual([{ id: 'home', href: '#home' }, { id: 'reports', href: '#reports' }]);
    expect(location.hash).toBe('#home');
    expect(one(bar, '[data-pane-menu]')).toBeNull();
  });

  it('the keys: Left and Right in the line, Down into a menu, the arrows in it, Escape back', async () => {
    const bar = await mount();
    const focused = () => bar.shadowRoot!.activeElement;

    entry(bar, 'Home').focus();
    key(entry(bar, 'Home'), 'ArrowRight');
    expect(focused()).toBe(entry(bar, 'Old'));
    key(entry(bar, 'Old'), 'End');
    expect(focused()).toBe(entry(bar, 'Reports'));
    key(entry(bar, 'Reports'), 'ArrowLeft');
    expect(focused()).toBe(entry(bar, 'Administration'));

    key(entry(bar, 'Administration'), 'ArrowDown');
    expect(focused()).toBe(all(bar, '.pane-tab')[0]);
    key(all(bar, '.pane-tab')[0]!, 'ArrowDown');
    expect(focused()).toBe(all(bar, '.pane-tab')[1]);
    expect(texts(bar, '.pane[data-shown] .pane-item-label')).toEqual(['Users', 'Roles']);
    key(all(bar, '.pane-tab')[1]!, 'ArrowRight');
    expect(focused()!.textContent).toBe('Users');
    key(focused() as HTMLElement, 'ArrowDown');
    expect(focused()!.textContent).toBe('Roles2');
    key(focused() as HTMLElement, 'ArrowLeft');
    expect(focused()).toBe(all(bar, '.pane-tab')[1]);

    key(focused() as HTMLElement, 'Escape');
    expect(one(bar, '[data-pane-menu]')).toBeNull();
    expect(focused()).toBe(entry(bar, 'Administration'));
  });

  it('a pointer down outside closes the menu, one on an entry does not', async () => {
    const bar = await mount();

    entry(bar, 'Reports').click();
    entry(bar, 'Reports').dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
    expect(one(bar, '[data-pane-menu]')).not.toBeNull();

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
    expect(one(bar, '[data-pane-menu]')).toBeNull();
  });

  it('the actions: a button that calls onSelect, or a menu button with the menu', async () => {
    const onSelect = vi.fn();
    const menu = [{ label: 'Dark' }];

    const bar = await mount((each) => {
      each.actions = [
        { id: 'bell', label: 'Notifications', icon: 'url("b.svg")', onSelect },
        { id: 'settings', label: 'Settings', icon: 'url("s.svg")', menu },
      ];
    });
    const [bell, settings] = all(bar, '.action') as [HTMLElement, HTMLElement & { items: unknown }];

    expect(bell.getAttribute('aria-label')).toBe('Notifications');
    expect([tooltipOf(bell), bell.title]).toEqual(['Notifications', '']);
    expect(bell.querySelector<HTMLElement>('.action-icon')!.style.maskImage).toContain('b.svg');
    bell.click();
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(settings.items).toEqual(menu);
  });

  it('the user: the initials or the picture; with a menu a button, the user on top of its menu', async () => {
    const bar = await mount((each) => {
      each.user = { name: 'Anna Schmidt', detail: 'Administrator' };
    });

    expect(one(bar, '.avatar').shadowRoot?.textContent).toBe('AS');
    expect(one(bar, '.user').getAttribute('role')).toBe('img');
    expect(one(bar, '.user').getAttribute('aria-label')).toBe('Anna Schmidt');

    const signOut = { label: 'Sign out' };

    bar.user = { name: 'Anna Schmidt', avatar: 'anna.png' };
    bar.userMenu = [{ label: 'Profile' }, { items: [signOut] }];
    await settle();

    const button = one(bar, '.user') as HTMLElement & { items: unknown };

    expect(one(bar, '.avatar').getAttribute('src')).toBe('anna.png');
    expect(button.getAttribute('aria-label')).toBe('Account: Anna Schmidt');
    expect(button.items).toEqual([{ label: 'Profile' }, { items: [signOut] }]);
    expect(button.shadowRoot!.querySelector('[data-menu-popup]')!.getAttribute('aria-label')).toBe('Anna Schmidt');
    expect(one(bar, '.user-header-name').textContent).toBe('Anna Schmidt');
    expect(bar.shadowRoot!.querySelector('.user-header-detail')).toBeNull();

    bar.user = { name: 'Anna Schmidt', detail: 'Administrator' };
    await settle();
    expect(one(bar, '.user-header-detail').textContent).toBe('Administrator');
  });

  it('its texts in the provider\'s language', async () => {
    const provider = document.createElement('test-top-bar-provider') as AppRootType;

    provider.i18n = {
      currentLocale: () => 'de',
      translate: (namespace, name) => (namespace === 'ui' && name === 'topBarGeneral' ? 'Allgemein' : null),
    };

    const bar = document.createElement('test-top-bar') as TopBarElement;

    bar.items = items;
    provider.append(bar);
    document.body.append(provider);
    await settle();
    entry(bar, 'Administration').click();
    expect(texts(bar, '.pane-tab-label')).toEqual(['Allgemein', 'Access']);
  });
});
