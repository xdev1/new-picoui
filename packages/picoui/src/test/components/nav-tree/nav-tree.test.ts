import { describe, expect, it, vi } from 'vitest';

import {
  entriesOf,
  folderPathOf,
  foldersOf,
  groupsOf,
  outerFolderOf,
} from '../../../main/components/nav-tree/groups.js';
import type {
  AppRootElement as AppRootType,
  NavTreeItem,
  NavTreeNavigateDetail,
  TooltipElement,
} from '../../../main/index.js';
import { AppRootElement, NavTreeElement } from '../../../main/index.js';

customElements.define('test-nav-tree', class extends NavTreeElement {});
customElements.define('test-nav-tree-provider', class extends AppRootElement {});

const items: readonly NavTreeItem[] = [
  { id: 'home', label: 'Home', href: '#home', description: 'The start page' },
  { id: 'employees', label: 'Employees', href: '#employees', group: 'People', icon: 'url("e.svg")' },
  { id: 'teams', label: 'Teams', href: '#teams', group: 'People', folder: 'Structure' },
  { id: 'sites', label: 'Sites', href: '#sites', group: 'People', folder: 'Structure' },
  {
    id: 'invoices',
    label: 'Invoices',
    href: '#invoices',
    group: 'Finance',
    badge: { text: '3', tone: 'danger', label: '3 open' },
  },
];

// Lets the scheduled render (a microtask) and a `slotchange` happen.
const settle = () => new Promise((resolve) => setTimeout(resolve));

async function mount(set: (tree: NavTreeElement) => void = () => {}, html = ''): Promise<NavTreeElement> {
  const tree = document.createElement('test-nav-tree') as NavTreeElement;

  tree.items = items;
  set(tree);
  tree.innerHTML = html;
  document.body.append(tree);
  await settle();

  return tree;
}

const all = (tree: NavTreeElement, selector: string) => [...tree.shadowRoot!.querySelectorAll<HTMLElement>(selector)];
const one = (tree: NavTreeElement, selector: string) => tree.shadowRoot!.querySelector<HTMLElement>(selector)!;
const texts = (tree: NavTreeElement, selector: string) => all(tree, selector).map((each) => each.textContent);
// The button of an item of `items`, found by its label.
const link = (tree: NavTreeElement, id: string) => {
  const label = items.find((item) => item.id === id)!.label;

  return all(tree, '.item').find((each) => each.querySelector('.item-label')!.textContent === label)!;
};

// Reading the tree's shadow root runs the batched render (a toggle opened or closed).
const flush = (target: HTMLElement) => void ((target.getRootNode() as ShadowRoot).host as HTMLElement).shadowRoot;

const key = (target: HTMLElement, name: string) => {
  target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, composed: true, cancelable: true }));
  flush(target);
};

const click = (target: HTMLElement) => {
  target.click();
  flush(target);
};

// The text of this package's tooltip around an element (`''`: no tooltip around it).
function tooltipOf(element: Element): string {
  const parent = element.parentElement;

  return parent !== null && /^internal-.+-tooltip-\d+$/.test(parent.localName) ? (parent as TooltipElement).text : '';
}

describe('the grouping', () => {
  it('groups and folders in the order of their first item, those without a name first', () => {
    expect(groupsOf(items).map((group) => [group.name, group.items.length])).toEqual([['', 1], ['People', 3], [
      'Finance',
      1,
    ]]);

    const { loose, folders } = foldersOf(items.filter((item) => item.group === 'People'));

    expect(loose.map((item) => item.id)).toEqual(['employees']);
    expect(folders.map((folder) => [folder.name, folder.items.length])).toEqual([['Structure', 2]]);
    expect(foldersOf([])).toEqual({ loose: [], folders: [] });
  });

  it('keeps the nav tree\'s items without a folder at their place among the folders', () => {
    const items: readonly NavTreeItem[] = [
      { id: 'a', label: 'A', href: '#a', folder: 'First' },
      { id: 'b', label: 'B', href: '#b' },
      { id: 'c', label: 'C', href: '#c', folder: 'Second' },
      { id: 'd', label: 'D', href: '#d', folder: 'First' },
    ];

    const names = entriesOf(items).map((entry) =>
      'item' in entry ? entry.item.id : `${entry.folder.name}: ${entry.folder.items.map((item) => item.id).join()}`
    );

    expect(names).toEqual(['First: a,d', 'b', 'Second: c']);
  });
});

describe('subfolders', () => {
  const folders = [
    { name: 'Data', group: 'API', folder: 'Main' },
    { name: 'Deep', group: 'API', folder: 'Data' },
    { name: 'Loop', group: 'API', folder: 'Loop' },
    { name: 'Data', folder: 'Elsewhere' },
  ];

  it('a folder\'s path: the folder it is in first, at most two, by the item\'s group', () => {
    expect(folderPathOf(folders, { group: 'API', folder: 'Data' })).toEqual(['Main', 'Data']);
    // A folder in a subfolder counts as that subfolder.
    expect(folderPathOf(folders, { group: 'API', folder: 'Deep' })).toEqual(['Main', 'Data']);
    expect(folderPathOf(folders, { group: 'API', folder: 'Main' })).toEqual(['Main']);
    expect(folderPathOf(folders, { group: 'API', folder: 'Loop' })).toEqual(['Loop']);
    expect(folderPathOf(folders, { folder: 'Data' })).toEqual(['Elsewhere', 'Data']);
    expect(folderPathOf(folders, { group: 'API' })).toEqual([]);
    expect(outerFolderOf(folders)({ group: 'API', folder: 'Data' })).toBe('Main');
  });

  const nested: readonly NavTreeItem[] = [
    { id: 'base', label: 'base.ts', href: '#base', folder: 'api' },
    { id: 'columns', label: 'columns.ts', href: '#columns', folder: 'data-table' },
    { id: 'rows', label: 'rows.ts', href: '#rows', folder: 'data-table' },
    { id: 'theme', label: 'theme.ts', href: '#theme', folder: 'api' },
    { id: 'react', label: 'elements.ts', href: '#react', folder: 'react' },
  ];

  const mountNested = () =>
    mount((tree) => {
      tree.items = nested;
      tree.folders = [{ name: 'data-table', folder: 'api', icon: 'url("f.svg")' }];
    });

  it('shows a subfolder as a row of its folder, its items in it, the folder\'s items first', async () => {
    const tree = await mountNested();
    const api = all(tree, 'li[data-items]').find((each) => each.querySelector('.folder-name')!.textContent === 'api')!;
    const rows = [...api.querySelector('.folder-list')!.children].map((row) =>
      row.querySelector('.folder-name, .item-label')!.textContent
    );

    expect(texts(tree, '.folder-name')).toEqual(['api', 'data-table', 'react']);
    expect(rows).toEqual(['base.ts', 'data-table', 'theme.ts']);
    // The folder counts its subfolder's items.
    expect(texts(tree, '.folder-count')).toEqual(['4', '2', '1']);

    const sub = one(tree, 'li[data-subfolder]');

    expect([...sub.querySelectorAll('.subfolder-list .item-label')].map((each) => each.textContent)).toEqual([
      'columns.ts',
      'rows.ts',
    ]);
    expect(sub.querySelector('.folder-toggle .icon')).not.toBeNull();
  });

  it('a subfolder closes and opens on its own, and the keys go in and out of it', async () => {
    const tree = await mountNested();
    const focused = () => tree.shadowRoot!.activeElement;
    const toggleOf = (name: string) =>
      all(tree, '.folder-toggle').find((each) => each.querySelector('.folder-name')!.textContent === name)!;
    const itemOf = (label: string) =>
      all(tree, '.item').find((each) => each.querySelector('.item-label')!.textContent === label)!;

    click(toggleOf('data-table'));
    expect(toggleOf('data-table').getAttribute('aria-expanded')).toBe('false');
    expect(toggleOf('api').getAttribute('aria-expanded')).toBe('true');
    expect(itemOf('columns.ts').closest('[inert]')).not.toBeNull();

    toggleOf('data-table').focus();
    key(toggleOf('data-table'), 'ArrowRight');
    key(toggleOf('data-table'), 'ArrowRight');
    expect(focused()).toBe(itemOf('columns.ts'));
    key(itemOf('rows.ts'), 'ArrowLeft');
    expect(focused()).toBe(toggleOf('data-table'));

    // Closed, Left goes to its folder.
    key(toggleOf('data-table'), 'ArrowLeft');
    key(toggleOf('data-table'), 'ArrowLeft');
    expect(focused()).toBe(toggleOf('api'));

    // Down from the folder's first item reaches the subfolder.
    itemOf('base.ts').focus();
    key(itemOf('base.ts'), 'ArrowDown');
    expect(focused()).toBe(toggleOf('data-table'));
  });

  it('collapsed folders: the active item\'s folder and subfolder open', async () => {
    const tree = await mount((tree) => {
      tree.items = nested;
      tree.folders = [{ name: 'data-table', folder: 'api' }];
      tree.collapsedFolders = true;
      tree.active = 'rows';
    });

    expect(all(tree, '.folder-toggle').map((each) => each.getAttribute('aria-expanded'))).toEqual([
      'true',
      'true',
      'false',
    ]);
  });
});

describe('the nav tree', () => {
  it('shows the groups as headings, the folders with a count, the items as buttons', async () => {
    const tree = await mount();

    expect(texts(tree, '.section-label')).toEqual(['People', 'Finance']);
    expect(texts(tree, '.item-label')).toEqual(['Home', 'Employees', 'Teams', 'Sites', 'Invoices']);
    expect(one(tree, '.folder-name').textContent).toBe('Structure');
    expect(one(tree, '.folder-count').textContent).toBe('2');
    // Buttons, not links: no URL in the browser's status line.
    expect(all(tree, '.item').map((each) => [each.localName, each.hasAttribute('href')])).toEqual(
      items.map(() => ['button', false]),
    );
    // This package's tooltip around the item, no `title`.
    expect([tooltipOf(link(tree, 'home')), link(tree, 'home').title]).toEqual(['The start page', '']);
    expect(link(tree, 'home').getAttribute('aria-description')).toBe('The start page');
    expect(link(tree, 'employees').querySelector<HTMLElement>('.icon')!.style.maskImage).toContain('e.svg');
    expect(link(tree, 'invoices').querySelector('.badge')!.textContent).toBe('3');
    expect(link(tree, 'invoices').querySelector('.badge')!.getAttribute('aria-hidden')).toBe('true');
    expect(link(tree, 'invoices').querySelector('.badge-label')!.textContent).toBe('3 open');
  });

  it('marks the active item and the marked ones', async () => {
    const tree = await mount((each) => {
      each.active = 'teams';
      each.marked = ['home'];
    });

    expect(texts(tree, '[aria-current="page"] .item-label')).toEqual(['Teams']);
    expect(link(tree, 'home').querySelector('.dot')).not.toBeNull();
    expect(link(tree, 'teams').querySelector('.dot')).toBeNull();

    tree.active = 'home';
    await settle();
    expect(texts(tree, '[aria-current="page"] .item-label')).toEqual(['Home']);
  });

  it('a click fires navigate; an item that nobody canceled is opened by script', async () => {
    const tree = await mount();
    const details: NavTreeNavigateDetail[] = [];

    tree.addEventListener('navigate', (event) => details.push((event as CustomEvent<NavTreeNavigateDetail>).detail));

    link(tree, 'teams').click();
    expect(details).toEqual([{ id: 'teams', href: '#teams' }]);
    expect(location.hash).toBe('#teams');

    // A router cancels it and navigates itself.
    tree.addEventListener('navigate', (event) => event.preventDefault());
    link(tree, 'sites').click();
    expect(details).toHaveLength(2);
    expect(location.hash).toBe('#teams');
  });

  it('a folder closes and opens; closed, its items are inert', async () => {
    const tree = await mount();
    const toggle = one(tree, '.folder-toggle');
    const box = () => toggle.closest('li')!.querySelector('.collapse')!;

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(box().hasAttribute('inert')).toBe(false);

    click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(box().hasAttribute('inert')).toBe(true);
    expect(box().getAttribute('aria-hidden')).toBe('true');
    expect(box().hasAttribute('data-open')).toBe(false);

    click(toggle);
    expect(box().hasAttribute('inert')).toBe(false);
  });

  it('collapsed folders: closed but the active item\'s, which follows the active item', async () => {
    const items: NavTreeItem[] = [
      { id: 'a', label: 'A', href: '#a', folder: 'One' },
      { id: 'b', label: 'B', href: '#b', folder: 'Two' },
    ];

    const tree = await mount((each) => {
      each.items = items;
      each.collapsedFolders = true;
      each.active = 'b';
    });
    const expanded = () => all(tree, '.folder-toggle').map((each) => each.getAttribute('aria-expanded'));

    expect(expanded()).toEqual(['false', 'true']);

    tree.active = 'a';
    await settle();
    expect(expanded()).toEqual(['true', 'false']);

    // What the user closed stays closed.
    all(tree, '.folder-toggle')[0]!.click();
    await settle();
    tree.active = 'b';
    await settle();
    tree.active = 'a';
    await settle();
    expect(expanded()).toEqual(['false', 'false']);
  });

  it('collapsible groups: toggles with a count, "Other" for the items without a group', async () => {
    const tree = await mount((each) => {
      each.groupDisplay = 'collapsible';
    });

    expect(texts(tree, '.group-name')).toEqual(['Other', 'People', 'Finance']);
    expect(texts(tree, '.group-count')).toEqual(['1', '3', '1']);
    expect(all(tree, '.group-toggle').map((each) => each.getAttribute('aria-expanded'))).toEqual([
      'true',
      'true',
      'true',
    ]);

    all(tree, '.group-toggle')[1]!.click();
    expect(all(tree, '.group-toggle').map((each) => each.getAttribute('aria-expanded'))).toEqual([
      'true',
      'false',
      'true',
    ]);
  });

  it('many items: only the active item\'s group and the one without a name start open', async () => {
    const many: NavTreeItem[] = Array.from({ length: 40 }, (_unused, index) => ({
      id: `i${index}`,
      label: `Item ${index}`,
      href: `#i${index}`,
      ...(index === 0 ? {} : { group: `Group ${index % 3}` }),
    }));

    const tree = await mount((each) => {
      each.items = many;
      each.groupDisplay = 'collapsible';
      each.active = 'i4';
    });

    expect(texts(tree, '.group-name')).toEqual(['Other', 'Group 1', 'Group 2', 'Group 0']);
    expect(all(tree, '.group-toggle').map((each) => each.getAttribute('aria-expanded'))).toEqual([
      'true',
      'true',
      'false',
      'false',
    ]);
  });

  it('group-display="select": one group at a time, following the active item and the field', async () => {
    const tree = await mount((each) => {
      each.groupDisplay = 'select';
    });
    const select = () =>
      one(tree, '.group-select') as HTMLElement & { value: string; options: readonly { label: string }[] };

    expect(select().options.map((option) => option.label)).toEqual(['Other', 'People', 'Finance']);
    expect(texts(tree, '.item-label')).toEqual(['Home']);
    expect(all(tree, '.section-label')).toHaveLength(0);

    tree.active = 'invoices';
    await settle();
    expect(texts(tree, '.item-label')).toEqual(['Invoices']);
    expect(select().value).toBe('group:Finance');

    select().value = 'group:People';
    select().dispatchEvent(new Event('change', { bubbles: true }));
    expect(texts(tree, '.item-label')).toEqual(['Employees', 'Teams', 'Sites']);
  });

  it('the arrow keys move between the items and toggles, and work as in a tree', async () => {
    const tree = await mount();
    const focused = () => tree.shadowRoot!.activeElement;
    const toggle = one(tree, '.folder-toggle');

    link(tree, 'home').focus();
    key(link(tree, 'home'), 'ArrowDown');
    expect(focused()).toBe(link(tree, 'employees'));
    key(link(tree, 'employees'), 'ArrowDown');
    expect(focused()).toBe(toggle);
    key(toggle, 'End');
    expect(focused()).toBe(link(tree, 'invoices'));
    key(link(tree, 'invoices'), 'Home');
    expect(focused()).toBe(link(tree, 'home'));

    // At an end the key is left to the host.
    const up = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, composed: true, cancelable: true });

    link(tree, 'home').dispatchEvent(up);
    expect(up.defaultPrevented).toBe(false);

    // Left on an item: to its folder's toggle; Left there closes it, Right opens it, Right again goes in.
    link(tree, 'sites').focus();
    key(link(tree, 'sites'), 'ArrowLeft');
    expect(focused()).toBe(toggle);
    key(toggle, 'ArrowLeft');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');

    // Closed, its items are skipped.
    key(toggle, 'ArrowDown');
    expect(focused()).toBe(link(tree, 'invoices'));

    toggle.focus();
    key(toggle, 'ArrowRight');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    key(toggle, 'ArrowRight');
    expect(focused()).toBe(link(tree, 'teams'));
  });

  it('a row with a menu: this package\'s menu button and context menu with its entries', async () => {
    const onSelect = vi.fn();
    const menu = [{ label: 'Rename', onSelect }];

    const tree = await mount((each) => {
      each.items = [{ id: 'a', label: 'Alpha', href: '#a', menu }, { id: 'b', label: 'Beta', href: '#b', menu: [] }];
      each.folders = [];
    });
    const rows = all(tree, '.row');
    const button = one(tree, '.row-menu') as HTMLElement & { items: unknown; placement: string };

    expect(rows).toHaveLength(1);
    expect(rows[0]!.querySelector('.item-label')!.textContent).toBe('Alpha');
    expect(button.items).toEqual(menu);
    expect(button.placement).toBe('bottom-end');
    expect(button.getAttribute('aria-label')).toBe('Actions for Alpha');
    expect(button.getAttribute('tabindex')).toBe('-1');
    expect((rows[0]!.parentElement as HTMLElement & { items: unknown }).items).toEqual(menu);
  });

  it('an item\'s action: a button at its row\'s end, beside the item, before its menu', async () => {
    const onSelect = vi.fn();
    const navigate = vi.fn((event: Event) => event.preventDefault());

    const tree = await mount((each) => {
      each.items = [
        { id: 'a', label: 'Alpha', href: '#a', action: { icon: 'url("p.svg")', label: 'Pin Alpha', onSelect } },
        {
          id: 'b',
          label: 'Beta',
          href: '#b',
          menu: [{ label: 'Rename' }],
          action: { icon: 'url("p.svg")', label: 'Unpin Beta', pressed: true, onSelect },
        },
        { id: 'c', label: 'Gamma', href: '#c' },
      ];
      each.folders = [];
    });
    const rows = all(tree, '.row');
    const actions = all(tree, '.item-action');

    tree.addEventListener('navigate', navigate);

    expect(rows).toHaveLength(2);
    expect(actions.map((action) => action.getAttribute('aria-label'))).toEqual(['Pin Alpha', 'Unpin Beta']);
    expect(actions.map((action) => action.getAttribute('aria-pressed'))).toEqual([null, 'true']);
    expect((actions[0]!.parentElement as TooltipElement).text).toBe('Pin Alpha');
    // Not in the item's button, and before the row's menu button.
    expect(actions[0]!.closest('.item')).toBeNull();
    expect(rows[1]!.querySelector('.row-menu')!.compareDocumentPosition(actions[1]!)).toBe(
      Node.DOCUMENT_POSITION_PRECEDING,
    );

    actions[0]!.click();
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('a folder\'s icon and menu from folders, by its name and group', async () => {
    const tree = await mount((each) => {
      each.folders = [
        { name: 'Structure', group: 'Finance', icon: 'url("wrong.svg")' },
        { name: 'Structure', group: 'People', icon: 'url("f.svg")', menu: [{ label: 'New team' }] },
      ];
    });
    const toggle = one(tree, '.folder-toggle');

    expect(toggle.querySelector<HTMLElement>('.icon')!.style.maskImage).toContain('f.svg');
    expect(toggle.parentElement!.classList.contains('row')).toBe(true);
    expect(toggle.parentElement!.querySelector('.row-menu')!.getAttribute('aria-label')).toBe('Actions for Structure');
  });

  it('the slots top and bottom have room only with content', async () => {
    const tree = await mount(() => {}, '<strong slot="top">Navigation</strong>');

    expect(one(tree, '.top').hidden).toBe(false);
    expect(one(tree, '.bottom').hidden).toBe(true);
  });

  it('the headline: a row on top and a line below the head, its icon only when given', async () => {
    const plain = await mount();

    expect(one(plain, '.headline').hidden).toBe(true);
    expect(one(plain, '.head').hasAttribute('data-headline')).toBe(false);

    const tree = await mount((each) => {
      each.headline = 'Back Office';
    });

    expect(tree.getAttribute('headline')).toBe('Back Office');
    expect(one(tree, '.headline').hidden).toBe(false);
    expect(one(tree, '.headline-text').textContent).toBe('Back Office');
    expect(one(tree, '.head').hasAttribute('data-headline')).toBe(true);
    expect(tree.headlineIcon).toBe('');
    expect(tree.shadowRoot!.querySelector('.headline-icon')).toBeNull();

    tree.headlineIcon = 'url("icon.svg")';
    await settle();
    expect(tree.getAttribute('headline-icon')).toBe('url("icon.svg")');
    expect(one(tree, '.headline-icon').style.maskImage).toBe('url("icon.svg")');

    tree.headline = '';
    await settle();
    expect(one(tree, '.headline').hidden).toBe(true);
    expect(one(tree, '.head').hasAttribute('data-headline')).toBe(false);
  });

  it('invalid attributes are the defaults, invalid properties throw', async () => {
    const tree = await mount((each) => {
      each.setAttribute('density', 'tiny');
      each.setAttribute('group-display', 'tabs');
      each.setAttribute('selection-appearance', 'loud');
    });

    expect(tree.density).toBe('normal');
    expect(tree.groupDisplay).toBe('sections');
    expect(tree.selectionAppearance).toBe('accent');
    expect(() => {
      tree.selectionAppearance = 'loud' as 'accent';
    }).toThrow(RangeError);
    expect(() => {
      tree.density = 'tiny' as 'compact';
    }).toThrow(RangeError);
    expect(() => {
      tree.groupDisplay = 'tabs' as 'select';
    }).toThrow(RangeError);
  });

  it('its texts in the provider\'s language', async () => {
    const provider = document.createElement('test-nav-tree-provider') as AppRootType;

    provider.i18n = {
      currentLocale: () => 'de',
      translate: (namespace, name) => (namespace === 'ui' && name === 'navTreeOther' ? 'Weitere' : null),
    };

    const tree = document.createElement('test-nav-tree') as NavTreeElement;

    tree.items = items;
    tree.groupDisplay = 'collapsible';
    provider.append(tree);
    document.body.append(provider);
    await settle();
    expect(texts(tree, '.group-name')[0]).toBe('Weitere');
  });
});

it('warns about an icon no framework renders', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const tree = document.createElement('test-nav-tree') as NavTreeElement;

  tree.headline = 'Boards';
  tree.headlineIcon = {} as never;
  document.body.append(tree);

  return vi.waitFor(() => {
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('picoui: nothing renders'), {});
    warn.mockRestore();
  });
});
