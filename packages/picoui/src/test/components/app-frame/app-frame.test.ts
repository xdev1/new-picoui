import { describe, expect, it, vi } from 'vitest';

import type {
  AppFrameModule,
  AppFrameNavigateDetail,
  AppRootElement as AppRootType,
  MenuButtonElement,
  MenuItem,
  MenuSection,
} from '../../../main/index.js';
import { AppFrameElement, AppRootElement } from '../../../main/index.js';

customElements.define('test-app-frame', class extends AppFrameElement {});
customElements.define('test-app-frame-provider', class extends AppRootElement {});

const MODULES: readonly AppFrameModule[] = [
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
  frame.modules = MODULES;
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
