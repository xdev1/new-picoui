import { describe, expect, it, vi } from 'vitest';

import type {
  AppFrameModule,
  AppFrameNavigateDetail,
  AppRootElement as AppRootType,
  MenuButtonElement,
  MenuItem,
  MenuSection,
  NavTreeElement,
} from '../../../main/index.js';
import { AppFrameElement, AppRootElement } from '../../../main/index.js';

customElements.define('test-app-frame', class extends AppFrameElement {});
customElements.define('test-app-frame-provider', class extends AppRootElement {});

const modules: readonly AppFrameModule[] = [
  { id: 'overview', label: 'Overview', href: '#/' },
  { id: 'boards', label: 'Boards', href: '#/boards', icon: 'url("b.svg")' },
  {
    id: 'people',
    label: 'People',
    children: [
      { id: 'members', label: 'Members', href: '#/members' },
      { id: 'guests', label: 'Guests', href: '#/guests' },
    ],
  },
];

// The crumbs: in the frame's breadcrumb, an element of this package.
const crumbsOf = (frame: AppFrameElement) => [
  ...frame.shadowRoot!.querySelector('.crumbs')!.shadowRoot!.querySelectorAll<HTMLElement>('.crumb'),
];

// Lets the scheduled render (a microtask) and a `slotchange` happen.
const settle = () => new Promise((resolve) => setTimeout(resolve));

async function mount(set: (frame: AppFrameElement) => void = () => {}, html = ''): Promise<AppFrameElement> {
  const frame = document.createElement('test-app-frame') as AppFrameElement;

  frame.heading = 'Board Manager';
  frame.modules = modules;
  set(frame);
  frame.innerHTML = html;
  document.body.append(frame);
  await settle();

  return frame;
}

const all = (
  frame: AppFrameElement,
  selector: string,
) => [...frame.shadowRoot!.querySelectorAll<HTMLElement>(selector)];

const one = (frame: AppFrameElement, selector: string) => frame.shadowRoot!.querySelector<HTMLElement>(selector)!;

// The `navigate` events of a frame, canceled (jsdom cannot navigate).
function navigations(frame: AppFrameElement): string[] {
  const hrefs: string[] = [];

  frame.addEventListener('navigate', (event) => {
    event.preventDefault();
    hrefs.push((event as CustomEvent<AppFrameNavigateDetail>).detail.href);
  });

  return hrefs;
}

describe('the app frame', () => {
  it('shows the title, the modules as tabs with the current one marked, and the content', async () => {
    const frame = await mount((each) => (each.active = 'boards'), '<main>Content</main>');

    expect(one(frame, '.title').textContent).toBe('Board Manager');
    expect(all(frame, '.tab').map((tab) => tab.textContent)).toEqual(['Overview', 'Boards']);
    expect(all(frame, '.tab[aria-current="page"]').map((tab) => tab.textContent)).toEqual(['Boards']);
    expect(one(frame, '.tab .icon').style.maskImage).toContain('b.svg');
    expect(frame.shadowRoot!.querySelector<HTMLSlotElement>('.content slot')!.name).toBe('');
  });

  it('a click on a module fires the cancelable navigate', async () => {
    const frame = await mount();
    const hrefs = navigations(frame);

    all(frame, '.tab')[1]!.click();
    expect(hrefs).toEqual(['#/boards']);
  });

  it('a folder is a menu button of its modules, current while it holds the active one', async () => {
    const frame = await mount((each) => (each.active = 'guests'));
    const hrefs = navigations(frame);
    const folder = one(frame, '.tab-folder') as MenuButtonElement;
    const items = folder.items as readonly MenuItem[];

    expect(folder.textContent).toBe('People');
    expect(folder.hasAttribute('data-current')).toBe(true);
    expect(items.map((item) => [item.label, item.checked])).toEqual([['Members', false], ['Guests', true]]);

    items[0]!.onSelect!();
    expect(hrefs).toEqual(['#/members']);
  });

  it('the narrow header\'s menu has every module, a folder\'s under its label, and is named by the current one', async () => {
    const frame = await mount((each) => (each.active = 'boards'));
    const menu = one(frame, '.modules-menu') as MenuButtonElement;
    const entries = menu.items as readonly (MenuItem | MenuSection)[];

    expect(one(frame, '.modules-label').textContent).toBe('Boards');
    expect(menu.getAttribute('aria-label')).toBe('Modules');
    expect(entries.map((entry) => entry.label)).toEqual(['Overview', 'Boards', 'People']);
    expect((entries[2] as MenuSection).items.map((item) => item.label)).toEqual(['Members', 'Guests']);
  });

  it('the breadcrumb: "Home", then the crumbs, the last one the current page', async () => {
    const frame = await mount((each) => {
      each.homeHref = '#/';
      each.crumbs = [{ label: 'Boards', href: '#/boards' }, { label: 'Supervisory Board', href: '#/boards/7' }];
    });

    const hrefs = navigations(frame);
    const crumbs = crumbsOf(frame);

    expect(crumbs.map((crumb) => [crumb.localName, crumb.textContent])).toEqual([
      ['button', 'Home'],
      ['button', 'Boards'],
      ['span', 'Supervisory Board'],
    ]);
    expect(crumbs[2]!.getAttribute('aria-current')).toBe('page');
    // Only "Home" has an icon, a house.
    expect(crumbs.map((crumb) => crumb.querySelector('.icon') !== null)).toEqual([true, false, false]);
    expect(one(frame, '.header').hasAttribute('data-crumbs')).toBe(true);
    // The app's slot of a crumb is passed on to the breadcrumb's entry (after "Home").
    expect(one(frame, '.crumbs > slot[name="crumb-1"]')!.slot).toBe('item-2');

    crumbs[0]!.click();
    crumbs[1]!.click();
    expect(hrefs).toEqual(['#/', '#/boards']);
  });

  it('on the start page "Home" is the current page', async () => {
    const frame = await mount();
    const home = crumbsOf(frame)[0]!;

    expect(home.localName).toBe('span');
    expect(home.getAttribute('aria-current')).toBe('page');
    expect(one(frame, '.header').hasAttribute('data-crumbs')).toBe(false);
  });

  it('hides the breadcrumb with `hideBreadcrumb`, also with crumbs', async () => {
    const frame = await mount((each) => {
      each.hideBreadcrumb = true;
      each.crumbs = [{ label: 'Boards', href: '/boards' }];
    });

    expect(one(frame, '.crumbs')).toBeNull();
    expect(one(frame, '.header').hasAttribute('data-crumbs')).toBe(false);
    expect(frame.hasAttribute('hide-breadcrumb')).toBe(true);
  });

  it('Back and Forward: none without steps, disabled at an end, named by the page, cancelable events', async () => {
    const frame = await mount();

    expect(all(frame, '.step')).toHaveLength(0);

    frame.back = { page: 'Boards' };
    await settle();

    const [back, forward] = all(frame, '.step') as [HTMLButtonElement, HTMLButtonElement];

    expect(back.getAttribute('aria-label')).toBe('Back to Boards');
    expect(back.disabled).toBe(false);
    expect(forward.getAttribute('aria-label')).toBe('Forward');
    expect(forward.disabled).toBe(true);

    const stepped = vi.fn((event: Event) => event.preventDefault());

    frame.addEventListener('back', stepped);
    back.click();
    expect(stepped).toHaveBeenCalledTimes(1);
  });

  it('closable: a close button at the end of the line, whose click only fires `close`', async () => {
    const frame = await mount();

    expect(one(frame, '.close')).toBeNull();

    frame.closable = true;
    await settle();

    const close = one(frame, '.close') as HTMLButtonElement;
    const closed = vi.fn();

    expect(close.getAttribute('aria-label')).toBe('Close');
    expect(one(frame, '.line').lastElementChild!.contains(close)).toBe(true);

    frame.addEventListener('close', closed);
    close.click();
    expect(closed).toHaveBeenCalledTimes(1);
    expect(frame.closable).toBe(true);
  });

  it('the title is a switcher with apps: a menu button, this app checked', async () => {
    const frame = await mount((each) => {
      each.switcher = [
        { id: 'boards', label: 'Board Manager', href: '/boards' },
        { id: 'hr', label: 'Human Resources', href: '/hr' },
      ];
      each.activeSwitcherItem = 'boards';
    });

    const hrefs = navigations(frame);
    const switcher = one(frame, '.title .switcher') as MenuButtonElement;
    const items = switcher.items as readonly MenuItem[];

    expect(switcher.textContent).toBe('Board Manager');
    expect(items.map((item) => [item.label, item.checked])).toEqual([['Board Manager', true], [
      'Human Resources',
      false,
    ]]);

    items[1]!.onSelect!();
    expect(hrefs).toEqual(['/hr']);
  });

  it('the icon\'s tile shows only with an icon', async () => {
    const plain = await mount();

    expect(one(plain, '.tile').hidden).toBe(true);

    const withIcon = await mount(() => {}, '<svg slot="icon"></svg>');

    await vi.waitFor(() => expect(one(withIcon, '.tile').hidden).toBe(false));
  });

  it('nav="tree": the modules in this package\'s nav tree, a folder its folder, the breadcrumb in the line', async () => {
    const frame = await mount((each) => {
      each.nav = 'tree';
      each.active = 'guests';
      each.crumbs = [{ label: 'Guests' }];
    });

    const tree = one(frame, '.side .tree') as unknown as NavTreeElement;

    expect(frame.getAttribute('nav')).toBe('tree');
    expect(one(frame, '.side-head .title').textContent).toBe('Board Manager');
    expect(all(frame, '.tab')).toHaveLength(0);
    expect(one(frame, '.line .crumbs')).not.toBeNull();
    expect(tree.active).toBe('guests');
    expect(tree.collapsedFolders).toBe(true);
    expect(tree.selectionAppearance).toBe('accent');
    expect(tree.items.map((item) => [item.id, item.href, item.folder])).toEqual([
      ['overview', '#/', undefined],
      ['boards', '#/boards', undefined],
      ['members', '#/members', 'People'],
      ['guests', '#/guests', 'People'],
    ]);
    expect(tree.folders.map((folder) => folder.name)).toEqual(['People']);
  });

  it('nav="tree": a click in the nav tree is the frame\'s navigate, with its detail; the nav tree\'s is not heard', async () => {
    const frame = await mount((each) => (each.nav = 'tree'));
    const hrefs = navigations(frame);
    const outer = vi.fn();

    document.body.addEventListener('navigate', outer);

    const tree = one(frame, '.tree');
    const boards = [...tree.shadowRoot!.querySelectorAll<HTMLElement>('.item')].find((item) =>
      item.textContent?.includes('Boards')
    )!;

    boards.click();
    document.body.removeEventListener('navigate', outer);

    expect(hrefs).toEqual(['#/boards']);
    expect(outer.mock.calls.map(([event]) => Object.keys((event as CustomEvent).detail))).toEqual([['href']]);
  });

  it('nav="tree": its button switches the rail (`toggle`); the rail has the modules\' icons, a folder a menu', async () => {
    const frame = await mount((each) => {
      each.nav = 'tree';
      each.active = 'members';
    });

    const toggles = vi.fn();

    frame.addEventListener('toggle', toggles);
    one(frame, '.collapse').click();
    await settle();

    expect(frame.collapsed).toBe(true);
    expect(toggles).toHaveBeenCalledOnce();
    expect(frame.shadowRoot!.querySelector('.tree')).toBeNull();
    expect(frame.shadowRoot!.querySelector('.side-head .title')).toBeNull();
    // The button is on top, the title is in the header's line, before the breadcrumb.
    expect([...one(frame, '.line').children].slice(0, 3).map((each) => each.classList[0])).toEqual([
      'title',
      'gap',
      'end',
    ]);
    expect(all(frame, '.title').map((title) => title.textContent)).toEqual(['Board Manager']);
    expect(frame.shadowRoot!.querySelector('.side-head .collapse')).not.toBeNull();
    expect(all(frame, '.rail-item').map((item) => item.getAttribute('aria-label'))).toEqual(['Overview', 'Boards']);
    expect(all(frame, '.rail-initials').map((mark) => mark.textContent)).toEqual(['OV', 'PE']);

    const folder = one(frame, '.rail-folder') as MenuButtonElement;

    expect(folder.hasAttribute('data-current')).toBe(true);
    expect(folder.placement).toBe('right-start');
    expect((folder.items as readonly MenuItem[]).map((item) => item.label)).toEqual(['Members', 'Guests']);
    expect(one(frame, '.collapse').getAttribute('aria-label')).toBe('Expand navigation');
  });

  it('nav="tree": the subheading below the title, in the open column only', async () => {
    const frame = await mount((each) => {
      each.nav = 'tree';
      each.subheading = 'Our boards';
    });

    expect(one(frame, '.side .titles > .subheading').textContent).toBe('Our boards');

    frame.collapsed = true;
    await settle();

    expect(frame.shadowRoot!.querySelector('.subheading')).toBeNull();
  });

  it('the user: at the column\'s foot with the name, in the rail and beside the tabs the avatar', async () => {
    const frame = await mount((each) => {
      each.nav = 'tree';
      each.user = { name: 'Jane Doe', detail: 'Sales' };
      each.userMenu = [{ label: 'Log out' }];
    });

    const account = () => one(frame, '.account') as MenuButtonElement;

    expect(account().closest('.side-user')).not.toBeNull();
    expect(account().querySelector('.account-name')!.textContent).toBe('Jane Doe');
    expect(account().placement).toBe('top-start');
    expect(account().getAttribute('aria-label')).toContain('Jane Doe');

    frame.collapsed = true;
    await settle();
    expect(account().querySelector('.account-name')).toBeNull();
    expect(account().placement).toBe('right-end');

    frame.nav = 'tabs';
    await settle();
    expect(account().closest('.header-user')).not.toBeNull();
    expect(all(frame, '.account')).toHaveLength(1);

    frame.userMenu = [];
    await settle();
    expect(one(frame, '.account').getAttribute('role')).toBe('img');
  });

  it('nav="rail": always the rail, whatever `collapsed`', async () => {
    const frame = await mount((each) => {
      each.nav = 'rail';
    });

    for (const collapsed of [false, true]) {
      frame.collapsed = collapsed;
      await settle();

      expect(all(frame, '.rail-item')).toHaveLength(2);
      expect(frame.shadowRoot!.querySelector('.tree, .collapse, button.tile')).toBeNull();
      expect(one(frame, '.line .title').textContent).toBe('Board Manager');
    }
  });

  it('the rail: the title is the way home, in place of the breadcrumb\'s "Home"', async () => {
    const hrefs: string[] = [];
    const frame = await mount((each) => {
      each.nav = 'rail';
      each.homeHref = '/start';
      each.crumbs = [{ label: 'Boards', href: '/boards' }, { label: 'Audit' }];
    });
    const labels = () =>
      [...one(frame, '.crumbs').shadowRoot!.querySelectorAll('.crumb')].map((crumb) => crumb.textContent);

    frame.addEventListener('navigate', (event) => {
      event.preventDefault();
      hrefs.push(event.detail.href);
    });

    expect(labels()).toEqual(['Boards', 'Audit']);
    expect(all(frame, '.crumbs > slot').map((slot) => slot.getAttribute('slot'))).toEqual(['item-0', 'item-1']);
    expect(one(frame, '.line > .separator')).not.toBeNull();

    one(frame, 'h1.title > .home').click();
    expect(hrefs).toEqual(['/start']);

    // The app's start page: only text.
    frame.crumbs = [];
    await settle();
    expect(one(frame, '.line > .title').getAttribute('aria-current')).toBe('page');
    expect(frame.shadowRoot!.querySelector('.home, .separator, .crumbs')).toBeNull();

    // A switcher's button leads nowhere itself.
    frame.crumbs = [{ label: 'Boards' }];
    frame.switcher = [{ id: 'hr', label: 'Human Resources', href: '/hr' }];
    await settle();
    expect(labels()).toEqual(['Home', 'Boards']);
    expect(frame.shadowRoot!.querySelector('.home, .side-head .rail-home')).toBeNull();
  });

  it('nav="rail": the button on top opens it over the content, with the labels, until a choice', async () => {
    const hrefs: string[] = [];
    const toggled = vi.fn();
    const frame = await mount((each) => {
      each.nav = 'rail';
    });
    const button = () => one(frame, '.rail-toggle');
    const isOpen = () => frame.shadowRoot!.querySelector('.tree') !== null;

    frame.addEventListener('toggle', toggled);
    frame.addEventListener('navigate', (event) => {
      event.preventDefault();
      hrefs.push(event.detail.href);
    });

    expect([button().getAttribute('aria-label'), button().getAttribute('aria-expanded')]).toEqual([
      'Expand navigation',
      'false',
    ]);

    button().click();
    expect(isOpen()).toBe(true);
    expect([button().getAttribute('aria-label'), button().getAttribute('aria-expanded')]).toEqual([
      'Collapse navigation',
      'true',
    ]);

    button().click();
    expect(isOpen()).toBe(false);

    // Escape, and the focus back on the button.
    button().click();
    one(frame, '.tree').focus();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    expect(isOpen()).toBe(false);

    // A press outside, not one inside.
    button().click();
    one(frame, '.side').dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
    expect(isOpen()).toBe(true);
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(isOpen()).toBe(false);

    // A choice.
    button().click();
    one(frame, '.tree').shadowRoot!.querySelector<HTMLElement>('.item')!.click();
    expect(hrefs).toHaveLength(1);
    expect(isOpen()).toBe(false);

    // Nothing of it is the app's.
    expect(frame.collapsed).toBe(false);
    expect(toggled).not.toHaveBeenCalled();

    // Another `nav` closes it for good.
    button().click();
    frame.nav = 'tabs';
    await settle();
    frame.nav = 'rail';
    await settle();
    expect(isOpen()).toBe(false);
  });

  it('nav="rail": three lines on top, and no icon of the app', async () => {
    const frame = await mount((each) => {
      each.nav = 'rail';
      each.crumbs = [{ label: 'Boards', href: '/boards' }, { label: 'Audit' }];
    });

    frame.insertAdjacentHTML('beforeend', '<svg slot="icon"></svg>');
    await vi.waitFor(() => expect(frame.querySelector('svg')!.assignedSlot).not.toBeNull());
    await settle();

    // Kept in a hidden place: the frame still knows of the icon.
    expect(frame.querySelector('svg')!.assignedSlot!.closest('[hidden]')).not.toBeNull();
    expect(all(frame, '.rail-toggle > .menu-icon')).toHaveLength(1);
    expect(all(frame, '.rail-toggle slot, .line slot[name="icon"], .tile')).toHaveLength(0);
    expect(one(frame, '.line').firstElementChild).toBe(one(frame, '.line > .title'));

    // The column shows it again.
    frame.nav = 'tree';
    await settle();
    await vi.waitFor(() =>
      expect(frame.querySelector('svg')!.assignedSlot).toBe(one(frame, '.side-head > .tile > slot'))
    );
    expect(one(frame, '.side-head > .tile').hidden).toBe(false);
  });

  it('nav="rail-minimal" is no value: the attribute is `tabs`', async () => {
    const frame = await mount();

    frame.setAttribute('nav', 'rail-minimal');
    expect(frame.nav).toBe('tabs');
  });

  it('nav: an invalid attribute is `tabs`, an invalid property throws', async () => {
    const frame = await mount();

    frame.setAttribute('nav', 'side');
    expect(frame.nav).toBe('tabs');
    expect(() => {
      frame.nav = 'side' as never;
    }).toThrow(RangeError);
  });

  it('takes its texts from the provider', async () => {
    const provider = document.createElement('test-app-frame-provider') as AppRootType;

    provider.i18n = {
      currentLocale: () => 'de-DE',
      translate: (_namespace, key) => (key === 'appFrameHome' ? 'Start' : null),
    };

    const frame = document.createElement('test-app-frame') as AppFrameElement;

    provider.append(frame);
    document.body.append(provider);
    await settle();

    expect(crumbsOf(frame)[0]!.textContent).toBe('Start');
  });
});
