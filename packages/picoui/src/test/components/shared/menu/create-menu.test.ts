import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Menu, MenuConfig, MenuState } from '../../../../main/index.js';
import { createMenu } from '../../../../main/index.js';

type Entry = { label: string; disabled?: boolean; check?: boolean; submenu?: boolean };

const FILE: readonly Entry[] = [
  { label: 'New' },
  { label: 'Open' },
  { label: 'Save', disabled: true },
  { label: 'Share', submenu: true },
  { label: 'Print' },
];

const SHARE: readonly Entry[] = [{ label: 'Email' }, { label: 'Link' }];

afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

// A client: an element per item with the menu's id, `data-active` on the highlighted one; a click selects.
function render(popup: HTMLElement, state: MenuState<Entry>, menu: () => Menu<Entry>): void {
  popup.replaceChildren(
    ...state.items.map((entry, index) => {
      const item = document.createElement('div');

      item.id = state.itemId(index);
      item.className = 'item';
      item.textContent = entry.label;
      item.toggleAttribute('data-active', index === state.activeIndex);
      item.addEventListener('click', () => menu().select(index));

      return item;
    }),
  );
}

function mount(settings: Partial<MenuConfig<Entry>> = {}) {
  const trigger = document.createElement('button');
  const popup = document.createElement('div');

  document.body.append(trigger, popup);

  const onSelect = vi.fn();
  // `render` is called the first time inside `createMenu`, before `menu` is set: the handlers read it later.
  let menu: Menu<Entry> | undefined;

  menu = createMenu<Entry>({
    items: FILE,
    triggerElement: trigger,
    popupContainer: popup,
    getLabel: (entry) => entry.label,
    isDisabled: (entry) => entry.disabled === true,
    render: (state) => render(popup, state, () => menu!),
    onSelect,
    ...settings,
  });

  return { menu, trigger, popup, onSelect };
}

function press(target: HTMLElement, key: string, options: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options });

  target.dispatchEvent(event);

  return event;
}

const active = (popup: HTMLElement) => popup.querySelector('[data-active]')?.textContent;

describe('createMenu', () => {
  it('sets the ARIA of the trigger and the popup', () => {
    const { trigger, popup } = mount();

    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBe(popup.id);
    expect(popup.getAttribute('role')).toBe('menu');
    expect(popup.getAttribute('tabindex')).toBe('-1');
    expect(popup.getAttribute('popover')).toBe('manual');
  });

  it('a click toggles it; from the keyboard (no pointer details) at the first item', () => {
    const { menu, trigger, popup } = mount();

    trigger.dispatchEvent(new MouseEvent('click', { detail: 1 }));
    expect(menu.state.open).toBe(true);
    expect(menu.state.activeIndex).toBe(-1);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(popup);

    trigger.dispatchEvent(new MouseEvent('click', { detail: 1 }));
    expect(menu.state.open).toBe(false);

    trigger.dispatchEvent(new MouseEvent('click', { detail: 0 }));
    expect(active(popup)).toBe('New');
  });

  it('↓ on the trigger opens at the first item, ↑ at the last', () => {
    const { menu, trigger, popup } = mount();

    press(trigger, 'ArrowUp');
    expect(active(popup)).toBe('Print');

    menu.close();
    press(trigger, 'ArrowDown');
    expect(active(popup)).toBe('New');
    expect(popup.getAttribute('aria-activedescendant')).toBe(menu.state.itemId(0));
  });

  it('↑ and ↓ wrap around and skip disabled items; Home and End', () => {
    const { trigger, popup } = mount();

    press(trigger, 'ArrowDown');
    press(popup, 'ArrowUp');
    expect(active(popup)).toBe('Print');

    press(popup, 'ArrowDown');
    expect(active(popup)).toBe('New');

    press(popup, 'ArrowDown');
    press(popup, 'ArrowDown');
    expect(active(popup)).toBe('Share');

    press(popup, 'End');
    expect(active(popup)).toBe('Print');

    press(popup, 'Home');
    expect(active(popup)).toBe('New');
  });

  it('typing jumps to an item; the same letter again goes on', () => {
    vi.useFakeTimers();

    const { trigger, popup } = mount({ items: [{ label: 'Paste' }, { label: 'Print' }, { label: 'Open' }] });

    press(trigger, 'ArrowDown');
    press(popup, 'p');
    expect(active(popup)).toBe('Print');

    press(popup, 'p');
    expect(active(popup)).toBe('Paste');

    vi.advanceTimersByTime(600);
    press(popup, 'o');
    expect(active(popup)).toBe('Open');
  });

  it('Enter chooses, closes and gives the focus back to the trigger', () => {
    const { menu, trigger, popup, onSelect } = mount();

    press(trigger, 'ArrowDown');
    press(popup, 'ArrowDown');
    press(popup, 'Enter');

    expect(onSelect).toHaveBeenCalledWith(FILE[1]);
    expect(menu.state.open).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it('a click on an item chooses it; a disabled one does nothing', () => {
    const { menu, trigger, popup, onSelect } = mount();

    trigger.dispatchEvent(new MouseEvent('click', { detail: 1 }));
    popup.querySelectorAll<HTMLElement>('.item')[2]!.click();
    expect(onSelect).not.toHaveBeenCalled();
    expect(menu.state.open).toBe(true);

    popup.querySelectorAll<HTMLElement>('.item')[4]!.click();
    expect(onSelect).toHaveBeenCalledWith(FILE[4]);
  });

  it('keepOpen: a check item keeps the menu open', () => {
    const { menu, trigger, popup, onSelect } = mount({
      items: [{ label: 'Grid', check: true }, { label: 'Close' }],
      keepOpen: (entry) => entry.check === true,
    });

    press(trigger, 'ArrowDown');
    press(popup, ' ');
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(menu.state.open).toBe(true);
  });

  it('Escape closes, the focus back on the trigger; Tab closes and lets the focus move on', () => {
    const { menu, trigger, popup } = mount();

    press(trigger, 'ArrowDown');
    expect(press(popup, 'Escape').defaultPrevented).toBe(true);
    expect(menu.state.open).toBe(false);
    expect(document.activeElement).toBe(trigger);

    press(trigger, 'ArrowDown');
    expect(press(popup, 'Tab').defaultPrevented).toBe(false);
    expect(menu.state.open).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it('a pointer down outside closes it; on the trigger or in the popup not', () => {
    const { menu, trigger, popup } = mount();

    menu.open();
    popup.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
    trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
    expect(menu.state.open).toBe(true);

    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
    expect(menu.state.open).toBe(false);
  });

  it('highlight: from the pointer, not on a disabled item; -1 clears it', () => {
    const { menu } = mount();

    menu.open();
    menu.highlight(1);
    expect(menu.state.activeIndex).toBe(1);

    menu.highlight(2);
    expect(menu.state.activeIndex).toBe(1);

    menu.highlight(-1);
    expect(menu.state.activeIndex).toBe(-1);
  });

  it('places the popup at its anchor by its placement', () => {
    const anchor = document.createElement('div');

    document.body.append(anchor);

    const { menu, popup } = mount({ anchorElement: anchor, placement: 'bottom-end' });

    menu.open();
    expect(popup.dataset['placement']).toBe('bottom-end');
    expect(anchor.style.getPropertyValue('anchor-name')).toMatch(/^--menu-/);
    expect(popup.style.getPropertyValue('position-anchor')).toBe(anchor.style.getPropertyValue('anchor-name'));

    menu.close();
    expect(anchor.hasAttribute('style')).toBe(false);
    expect(popup.hasAttribute('style')).toBe(false);
  });

  it('keeps the anchor names of others (a tooltip)', () => {
    const { menu, trigger } = mount();

    trigger.style.setProperty('anchor-name', '--tip');
    menu.open();
    expect(trigger.style.getPropertyValue('anchor-name')).toMatch(/^--tip, --menu-/);

    menu.close();
    expect(trigger.style.getPropertyValue('anchor-name')).toBe('--tip');
  });

  it('subscribe: each new state, until unsubscribed', () => {
    const { menu } = mount();
    const listener = vi.fn();
    const unsubscribe = menu.subscribe(listener);

    menu.open();
    expect(listener).toHaveBeenLastCalledWith(menu.state);

    unsubscribe();
    listener.mockClear();
    menu.close();
    expect(listener).not.toHaveBeenCalled();
  });

  it('update: new items; a highlight past them is cleared', () => {
    const { menu, trigger, popup } = mount();

    press(trigger, 'ArrowUp');
    menu.update({ items: FILE.slice(0, 2) });

    expect(menu.state.activeIndex).toBe(-1);
    expect(popup.querySelectorAll('.item')).toHaveLength(2);
  });

  it('destroy gives the elements back', () => {
    const { menu, trigger, popup } = mount();

    menu.destroy();

    expect(trigger.hasAttribute('aria-haspopup')).toBe(false);
    expect(trigger.hasAttribute('aria-expanded')).toBe(false);
    expect(popup.hasAttribute('role')).toBe(false);
    expect(popup.hasAttribute('popover')).toBe(false);
    expect(popup.hasAttribute('id')).toBe(false);

    trigger.dispatchEvent(new MouseEvent('click', { detail: 1 }));
    expect(menu.state.open).toBe(false);
  });
});

describe('a context menu', () => {
  it('openAt: at the point, the focus back where it was', () => {
    const area = document.createElement('div');
    const popup = document.createElement('div');

    area.tabIndex = 0;
    document.body.append(area, popup);
    area.focus();

    const onSelect = vi.fn();
    const menu = createMenu<Entry>({ items: FILE, popupContainer: popup, getLabel: (entry) => entry.label, onSelect });

    menu.openAt(40, 60, 'first');
    expect(menu.state.open).toBe(true);
    expect(menu.state.activeIndex).toBe(0);
    expect(popup.hasAttribute('data-at-point')).toBe(true);
    expect(popup.style.getPropertyValue('position')).toBe('fixed');

    press(popup, 'Escape');
    expect(document.activeElement).toBe(area);
    expect(popup.hasAttribute('data-at-point')).toBe(false);
    expect(popup.hasAttribute('style')).toBe(false);
  });
});

describe('a submenu', () => {
  function mountWithSubmenu() {
    const parent = mount({ submenu: (entry) => (entry.submenu === true ? child.menu : undefined) });
    const childPopup = document.createElement('div');

    document.body.append(childPopup);

    const childSelect = vi.fn();
    let childMenu: Menu<Entry> | undefined;

    childMenu = createMenu<Entry>({
      items: SHARE,
      popupContainer: childPopup,
      parent: parent.menu,
      getLabel: (entry) => entry.label,
      render: (state) => render(childPopup, state, () => childMenu!),
      onSelect: childSelect,
    });

    const child = { menu: childMenu, popup: childPopup, onSelect: childSelect };

    return { parent, child };
  }

  it('→ opens it at its item, ← closes it, the focus back on the parent', () => {
    const { parent, child } = mountWithSubmenu();

    press(parent.trigger, 'ArrowDown');
    press(parent.popup, 'End');
    press(parent.popup, 'ArrowUp');
    expect(active(parent.popup)).toBe('Share');

    press(parent.popup, 'ArrowRight');
    expect(child.menu.state.open).toBe(true);
    expect(parent.menu.state.submenuIndex).toBe(3);
    expect(active(child.popup)).toBe('Email');
    expect(document.activeElement).toBe(child.popup);
    expect(child.popup.dataset['placement']).toBe('right-start');
    expect(child.popup.style.getPropertyValue('position-anchor')).toBe(
      parent.popup.querySelectorAll<HTMLElement>('.item')[3]!.style.getPropertyValue('anchor-name'),
    );

    press(child.popup, 'ArrowLeft');
    expect(child.menu.state.open).toBe(false);
    expect(parent.menu.state.open).toBe(true);
    expect(parent.menu.state.submenuIndex).toBe(-1);
    expect(document.activeElement).toBe(parent.popup);
  });

  it('a click on its item toggles it, not onSelect', () => {
    const { parent, child } = mountWithSubmenu();

    parent.menu.open();
    parent.menu.select(3);
    expect(child.menu.state.open).toBe(true);
    expect(parent.onSelect).not.toHaveBeenCalled();

    parent.menu.select(3);
    expect(child.menu.state.open).toBe(false);
  });

  it('a choice in it closes both, the focus back on the trigger', () => {
    const { parent, child } = mountWithSubmenu();

    press(parent.trigger, 'ArrowDown');
    parent.menu.highlight(3);
    press(parent.popup, 'Enter');
    press(child.popup, 'ArrowDown');
    press(child.popup, 'Enter');

    expect(child.onSelect).toHaveBeenCalledWith(SHARE[1]);
    expect(child.menu.state.open).toBe(false);
    expect(parent.menu.state.open).toBe(false);
    expect(document.activeElement).toBe(parent.trigger);
  });

  it('a pointer down in it is inside its parent; closing the parent closes it', () => {
    const { parent, child } = mountWithSubmenu();

    parent.menu.open();
    parent.menu.select(3);
    child.popup.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
    expect(parent.menu.state.open).toBe(true);
    expect(child.menu.state.open).toBe(true);

    parent.menu.close();
    expect(child.menu.state.open).toBe(false);
  });

  it('a pointer down on another item of the parent closes it, not the parent', () => {
    const { parent, child } = mountWithSubmenu();

    parent.menu.open();
    parent.menu.select(3);
    parent.popup.querySelectorAll('.item')[0]!.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, composed: true }),
    );

    expect(child.menu.state.open).toBe(false);
    expect(parent.menu.state.open).toBe(true);
  });
});

describe('an item menu', () => {
  // "Open" (index 1) is an action with a menu of its own.
  function mountWithItemMenu() {
    const parent = mount({ itemMenu: (entry) => (entry.label === 'Open' ? child.menu : undefined) });
    const childPopup = document.createElement('div');

    document.body.append(childPopup);

    let childMenu: Menu<Entry> | undefined;

    childMenu = createMenu<Entry>({
      items: SHARE,
      popupContainer: childPopup,
      parent: parent.menu,
      getLabel: (entry) => entry.label,
      render: (state) => render(childPopup, state, () => childMenu!),
      onSelect: vi.fn(),
    });

    const child = { menu: childMenu, popup: childPopup };

    return { parent, child };
  }

  it('choosing the item still selects it', () => {
    const { parent, child } = mountWithItemMenu();

    parent.menu.open();
    parent.menu.select(1);

    expect(parent.onSelect).toHaveBeenCalledWith(FILE[1]);
    expect(child.menu.state.open).toBe(false);
    expect(parent.menu.state.open).toBe(false);
  });

  it('→, the ContextMenu key and Shift+F10 open it at its first item; ← closes it, the focus back on the parent', () => {
    const { parent, child } = mountWithItemMenu();

    for (const [key, options] of [['ArrowRight', {}], ['ContextMenu', {}], ['F10', { shiftKey: true }]] as const) {
      parent.menu.open('first');
      press(parent.popup, 'ArrowDown');
      press(parent.popup, key, options);

      expect(child.menu.state.open).toBe(true);
      expect(active(child.popup)).toBe('Email');
      expect(parent.menu.state.submenuIndex).toBe(1);

      press(child.popup, 'ArrowLeft');

      expect(child.menu.state.open).toBe(false);
      expect(document.activeElement).toBe(parent.popup);

      parent.menu.close();
    }
  });

  it('F10 alone and → on an item without one do nothing', () => {
    const { parent, child } = mountWithItemMenu();

    parent.menu.open('first');
    press(parent.popup, 'ArrowDown');
    press(parent.popup, 'F10');

    expect(child.menu.state.open).toBe(false);

    press(parent.popup, 'ArrowUp');
    press(parent.popup, 'ArrowRight');

    expect(child.menu.state.open).toBe(false);
  });

  it('toggleItemMenu() opens and closes it (its ⋯), only for an item with one', () => {
    const { parent, child } = mountWithItemMenu();

    parent.menu.open();
    parent.menu.toggleItemMenu(0);

    expect(child.menu.state.open).toBe(false);

    parent.menu.toggleItemMenu(1);

    expect(child.menu.state.open).toBe(true);
    expect(parent.onSelect).not.toHaveBeenCalled();

    parent.menu.toggleItemMenu(1);

    expect(child.menu.state.open).toBe(false);
  });
});
