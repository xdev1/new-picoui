import { afterEach, describe, expect, it, vi } from 'vitest';

import { createPopupMenu } from '../../../../main/components/shared/menu/create-popup-menu.js';
import type { PopupMenuConfig } from '../../../../main/components/shared/menu/types.js';
import type { MenuEntry } from '../../../../main/index.js';
import { createUiTheme } from '../../../../main/themes/index.js';

afterEach(() => {
  document.body.replaceChildren();
});

function mount(items: readonly MenuEntry[], config: Partial<PopupMenuConfig> = {}) {
  const trigger = document.createElement('button');
  const container = document.createElement('div');

  document.body.append(trigger, container);

  const menu = createPopupMenu({ items, triggerElement: trigger, container, ...config });
  // The menu's popup: the container's first child (its submenus' after it).
  const popup = container.firstElementChild as HTMLElement;
  const items_ = (container: Element = popup) => [...container.querySelectorAll<HTMLElement>('.menu-popup__item')];

  return { menu, trigger, container, popup, items: items_ };
}

describe('createPopupMenu', () => {
  it('renders the items with their roles, labels, details and shortcuts', () => {
    const { popup, items } = mount([
      { label: 'Copy', shortcut: 'Ctrl C' },
      { label: 'Theme', detail: 'Dark', submenu: [{ label: 'Dark' }] },
      { label: 'Delete', danger: true, disabled: true },
    ]);

    expect(popup.classList.contains('menu-popup')).toBe(true);
    expect(popup.dataset['theme']).toMatch(/^\d+$/);
    expect(items().map((item) => item.getAttribute('role'))).toEqual(['menuitem', 'menuitem', 'menuitem']);
    expect(items().map((item) => item.querySelector('.menu-popup__label')!.textContent)).toEqual([
      'Copy',
      'Theme',
      'Delete',
    ]);
    expect(items()[0]!.querySelector('.menu-popup__shortcut')!.textContent).toBe('Ctrl C');
    expect(items()[1]!.querySelector('.menu-popup__detail')!.textContent).toBe('Dark');
    expect(items()[1]!.getAttribute('aria-haspopup')).toBe('menu');
    expect(items()[1]!.querySelector('.menu-popup__arrow')).not.toBeNull();
    expect(items()[2]!.hasAttribute('data-danger')).toBe(true);
    expect(items()[2]!.getAttribute('aria-disabled')).toBe('true');
  });

  it('separates sections by lines, with a heading where they have a label', () => {
    const { popup } = mount([
      { label: 'New' },
      { label: 'Open' },
      { label: 'Sort', items: [{ label: 'By name' }, { label: 'By date' }] },
      { items: [{ label: 'Close' }] },
    ]);

    const kinds = [...popup.children].map((child) => child.className);

    expect(kinds).toEqual([
      'menu-popup__item',
      'menu-popup__item',
      'menu-popup__separator',
      'menu-popup__section',
      'menu-popup__separator',
      'menu-popup__item',
    ]);
    expect(popup.querySelector('[role="group"]')!.querySelector('.menu-popup__section-label')!.textContent).toBe(
      'Sort',
    );
  });

  it('calls the item\'s onSelect, and keeps the menu open for a checkbox or radio item', () => {
    const copy = vi.fn();
    const grid = vi.fn();

    const { menu, trigger, items } = mount([
      { label: 'Copy', onSelect: copy },
      { label: 'Grid', kind: 'checkbox', checked: true, onSelect: grid },
    ]);

    menu.open();
    items()[1]!.click();

    expect(grid).toHaveBeenCalledOnce();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    items()[0]!.click();

    expect(copy).toHaveBeenCalledOnce();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('marks checkbox and radio items, and makes room for marks and icons only when an item has one', () => {
    const { popup, items } = mount([
      { label: 'Grid', kind: 'checkbox', checked: true },
      { label: 'Compact', kind: 'radio' },
      { label: 'Help' },
    ]);

    expect(items().map((item) => item.getAttribute('role'))).toEqual([
      'menuitemcheckbox',
      'menuitemradio',
      'menuitem',
    ]);
    expect(items().map((item) => item.getAttribute('aria-checked'))).toEqual(['true', 'false', null]);
    expect(popup.hasAttribute('data-marks')).toBe(true);
    expect(popup.hasAttribute('data-icons')).toBe(false);
    expect(items()[2]!.querySelector('.menu-popup__mark')).not.toBeNull();
  });

  it('draws an item\'s icon as a mask, inline', () => {
    const { popup, items } = mount([{ label: 'Edit', icon: 'url(edit.svg)' }, { label: 'Help' }]);

    expect(popup.hasAttribute('data-icons')).toBe(true);
    expect(items()[0]!.querySelector<HTMLElement>('.menu-popup__icon')!.style.maskImage).toContain('edit.svg');
    expect(items()[1]!.querySelector<HTMLElement>('.menu-popup__icon')!.style.maskImage).toBe('');
    expect(items()[1]!.querySelector<HTMLElement>('.menu-popup__icon')!.hasAttribute('data-empty')).toBe(true);
    expect(items()[0]!.querySelector<HTMLElement>('.menu-popup__icon')!.hasAttribute('data-empty')).toBe(false);
  });

  it('creates the submenus with popups of their own after the popup, and opens them', () => {
    const pdf = vi.fn();

    const { menu, popup, items } = mount([
      { label: 'Copy' },
      { label: 'Export', submenu: [{ label: 'PDF', onSelect: pdf }, { label: 'More', submenu: [{ label: 'XML' }] }] },
    ]);

    const submenu = popup.nextElementSibling as HTMLElement;
    const nested = submenu.nextElementSibling as HTMLElement;

    expect(submenu.classList.contains('menu-popup')).toBe(true);
    expect(submenu.hasAttribute('data-child')).toBe(true);
    expect(popup.hasAttribute('data-child')).toBe(false);
    expect(popup.getAttribute('part')).toBe('menu');
    expect(submenu.getAttribute('part')).toBe('menu submenu');
    expect(nested.getAttribute('part')).toBe('menu submenu');
    expect(items(submenu).map((item) => item.textContent)).toEqual(['PDF', 'More']);
    expect(items(nested).map((item) => item.textContent)).toEqual(['XML']);

    menu.open();
    items()[1]!.click();

    expect(items()[1]!.getAttribute('aria-expanded')).toBe('true');

    items(submenu)[0]!.click();

    expect(pdf).toHaveBeenCalledOnce();
  });

  it('gives an item with a menu of its own a ⋯ that opens it, while a click on the item chooses it', () => {
    const open = vi.fn();
    const close = vi.fn();

    const { menu, popup, items } = mount([{
      label: 'Board Manager',
      onSelect: open,
      menu: [{ label: 'Close', onSelect: close }],
    }]);
    const itemMenu = popup.nextElementSibling as HTMLElement;
    const button = items()[0]!.querySelector<HTMLElement>('.menu-popup__item-menu-button')!;

    expect(items()[0]!.getAttribute('role')).toBe('menuitem');
    expect(items(itemMenu).map((item) => item.textContent)).toEqual(['Close']);

    menu.open();
    button.click();

    expect(open).not.toHaveBeenCalled();
    expect(items()[0]!.hasAttribute('data-item-menu-open')).toBe(true);

    items(itemMenu)[0]!.click();

    expect(close).toHaveBeenCalledOnce();

    menu.open();
    items()[0]!.click();

    expect(open).toHaveBeenCalledOnce();
  });

  it('builds the submenus again for new items', () => {
    const { menu, popup } = mount([{ label: 'A', submenu: [{ label: 'A1' }] }]);

    menu.update({ items: [{ label: 'B', submenu: [{ label: 'B1' }] }, { label: 'C', submenu: [{ label: 'C1' }] }] });

    const popups = [...document.body.querySelectorAll('.menu-popup')];

    expect(popups).toHaveLength(3);
    expect(popups[0]).toBe(popup);
    expect(popups.slice(1).map((each) => each.textContent)).toEqual(['B1', 'C1']);
  });

  it('creates its popups in the container, siblings, and removes them all when destroyed', () => {
    const { menu, container, popup, trigger } = mount([{ label: 'A', submenu: [{ label: 'A1' }] }]);

    expect([...container.children]).toHaveLength(2);
    expect(popup.nextElementSibling?.hasAttribute('data-child')).toBe(true);

    menu.destroy();

    expect(container.children).toHaveLength(0);
    expect(trigger.hasAttribute('aria-haspopup')).toBe(false);
  });

  it('gives each look its own number: themes with the same values share one', () => {
    const first = mount([{ label: 'A' }], { theme: createUiTheme({ accentColor: 'teal' }) });
    const second = mount([{ label: 'A' }], { theme: createUiTheme({ accentColor: 'teal' }) });
    const third = mount([{ label: 'A' }], { theme: createUiTheme({ accentColor: 'navy' }) });

    expect(first.popup.dataset['theme']).toBe(second.popup.dataset['theme']);
    expect(first.popup.dataset['theme']).not.toBe(third.popup.dataset['theme']);
  });

  it('as sheets: an entry back to the parent first in a child, the parent covered while the child is open', () => {
    const { menu, popup, items } = mount([{ label: 'Export', submenu: [{ label: 'PDF' }] }], { sheet: true });
    const submenu = popup.nextElementSibling as HTMLElement;

    expect(popup.hasAttribute('data-sheet')).toBe(true);
    expect(submenu.hasAttribute('data-sheet')).toBe(true);
    expect(items(submenu).map((item) => item.textContent)).toEqual(['Back to Export', 'PDF']);
    expect(items(submenu)[0]!.hasAttribute('data-back')).toBe(true);
    expect(submenu.querySelector('.menu-popup__separator')).not.toBeNull();

    menu.open();
    items()[0]!.click();

    expect(popup.hasAttribute('data-covered')).toBe(true);

    items(submenu)[0]!.click();

    expect(popup.hasAttribute('data-covered')).toBe(false);
    expect(document.activeElement).toBe(popup);
  });

  it('switches sheets on and off by update()', () => {
    const { menu, popup } = mount([{ label: 'Export', submenu: [{ label: 'PDF' }] }]);
    const submenu = () => popup.nextElementSibling as HTMLElement;

    expect(submenu().textContent).toBe('PDF');

    menu.update({ sheet: true });

    expect(popup.hasAttribute('data-sheet')).toBe(true);
    expect(submenu().textContent).toBe('Back to ExportPDF');

    menu.update({ sheet: false });

    expect(popup.hasAttribute('data-sheet')).toBe(false);
    expect(submenu().textContent).toBe('PDF');
  });

  it('has sheets on a phone without the setting, follows it, and keeps a given value', () => {
    // A made-up phone: the media query of a narrow window with a touch screen, which the test switches.
    const listeners = new Set<() => void>();
    const phone = {
      matches: true,
      addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
    };
    const matchMedia = vi.spyOn(globalThis, 'matchMedia').mockReturnValue(phone as unknown as MediaQueryList);

    const turn = (matches: boolean) => {
      phone.matches = matches;

      for (const listener of [...listeners]) {
        listener();
      }
    };

    const { menu, popup } = mount([{ label: 'Export', submenu: [{ label: 'PDF' }] }]);
    const fixed = mount([{ label: 'Copy' }], { sheet: false });

    expect(matchMedia).toHaveBeenCalledWith('(max-width: 37.5em) and (pointer: coarse)');
    expect(popup.hasAttribute('data-sheet')).toBe(true);
    expect(popup.nextElementSibling!.textContent).toBe('Back to ExportPDF');
    expect(fixed.popup.hasAttribute('data-sheet')).toBe(false);

    turn(false);

    expect(popup.hasAttribute('data-sheet')).toBe(false);
    expect(popup.nextElementSibling!.textContent).toBe('PDF');

    turn(true);

    expect(popup.hasAttribute('data-sheet')).toBe(true);
    expect(fixed.popup.hasAttribute('data-sheet')).toBe(false);

    // A value given later is kept, whatever the window.
    menu.update({ sheet: false });
    turn(false);
    turn(true);

    expect(popup.hasAttribute('data-sheet')).toBe(false);

    menu.destroy();
    fixed.menu.destroy();

    expect(listeners.size).toBe(0);
    matchMedia.mockRestore();
  });

  it('takes the back entry\'s text from the adapter', () => {
    const { popup } = mount([{ label: 'Export', submenu: [{ label: 'PDF' }] }], {
      sheet: true,
      i18n: {
        currentLocale: () => 'de-DE',
        translate: (namespace, key, params) =>
          namespace === 'ui' && key === 'menuBackTo' ? `Zurück zu ${String(params?.['menu'])}` : null,
      },
    });

    expect((popup.nextElementSibling as HTMLElement).querySelector('.menu-popup__label')!.textContent).toBe(
      'Zurück zu Export',
    );
  });
});

it('shows a description below the label, or the app\'s content in place of both', async () => {
  const container = document.createElement('div');
  const trigger = document.createElement('button');

  document.body.append(container, trigger);

  const menu = createPopupMenu({
    container,
    triggerElement: trigger,
    items: [
      { label: 'Ada', description: 'ada@example.com' },
      { label: 'Ben', description: 'ben@example.com', content: () => document.createElement('hr') },
    ],
  });

  menu.open();

  const [ada, ben] = [...container.querySelectorAll('[role="menuitem"]')];

  expect(ada!.querySelector('.menu-popup__description')!.textContent).toBe('ada@example.com');
  expect(ada!.getAttribute('aria-label')).toBe('Ada');
  expect(ada!.getAttribute('aria-description')).toBe('ada@example.com');
  expect(ben!.querySelector('hr')).not.toBeNull();
  expect(ben!.querySelector('.menu-popup__label, .menu-popup__description')).toBeNull();
  expect(ben!.getAttribute('aria-label')).toBe('Ben');
  expect(ben!.getAttribute('aria-description')).toBe('ben@example.com');
  menu.destroy();
});
