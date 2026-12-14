// The ready popup menu is internal (the menu button's): the demo shows it on its own too.
import { createPopupMenu } from '../../main/components/shared/menu/create-popup-menu.js';
import { createMenuTheme } from '../../main/components/shared/menu/default-theme.js';
import type { PopupMenu, PopupMenuConfig } from '../../main/components/shared/menu/types.js';
import type { Menu, MenuEntry, MenuHandle, MenuPlacement, MenuState, SwitchElement } from '../../main/index.js';
import { createMenu } from '../../main/index.js';
import './menu-demo.css';

export { MenuDemo };

// An item of the headless example: the client's own type (the menu does not look into it).
type Entry = {
  id: string;
  label: string;
  // A line before the item's group, when it changes.
  group?: string;
  kind?: 'check' | 'radio';
  shortcut?: string;
  disabled?: boolean;
  danger?: boolean;
  submenu?: boolean;
};

const CHECK_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5l10 -10"/></svg>';

const CHEVRON_RIGHT_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6l-6 6"/></svg>';

// Icons as CSS images (the popup menu draws them as masks: only their shape counts).
const svgUrl = (shape: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>${shape}</svg>`,
    )
  }")`;

const EDIT_ICON = svgUrl(`<path d='M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4'/>`);
const COPY_ICON = svgUrl(
  `<rect x='8' y='8' width='12' height='12' rx='2'/><path d='M16 8v-2a2 2 0 0 0 -2 -2h-8a2 2 0 0 0 -2 2v8a2 2 0 0 0 2 2h2'/>`,
);
const TRASH_ICON = svgUrl(
  `<path d='M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12M9 7v-3h6v3'/>`,
);

// The theme example's checkbox: a filled box behind a tick, an empty box when unchecked.
const BOX_TICK = svgUrl(`<path d='M7 12.5l3.5 3.5l6.5 -7' stroke-width='2.5'/>`);
const BOX_FILLED = svgUrl(`<rect x='3' y='3' width='18' height='18' rx='4' fill='black' stroke='none'/>`);
const BOX_EMPTY = svgUrl(`<rect x='3.75' y='3.75' width='16.5' height='16.5' rx='3.5' stroke-width='1.5'/>`);

const DOTS_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v.01M12 12v.01M12 19v.01"/></svg>';

// The demo of the menus (`createMenu()`, the popup menu), as a light DOM custom element without attributes, so a page can show it alone
// (index.html) or together with the demos of other components. Exported and not registered: the page registers it
// under a tag name of its choice. The buttons, the popups and their items are the demo's (`renderMenu`, `demo.css`);
// the menus do the rest. What is chosen is logged below.
class MenuDemo extends HTMLElement {
  #menus: Menu<Entry>[] = [];
  #popupMenus: PopupMenu[] = [];
  #columns = new Set(['name', 'date']);
  #density = 'normal';
  #checks = new Set(['grid']);

  connectedCallback(): void {
    if (this.#menus.length === 0 && this.#popupMenus.length === 0) {
      this.#render();
    }
  }

  disconnectedCallback(): void {
    for (const menu of [...this.#menus, ...this.#popupMenus]) {
      menu.destroy();
    }

    this.#menus = [];
    this.#popupMenus = [];
  }

  #render(): void {
    this.innerHTML = `
  <div class="menu-demo ui-stack">
    <ui-switch data-sheets label="Sheets" description="A phone's layout: every popup menu at the bottom of the window, a child sheet with &quot;Back to …&quot;"></ui-switch>
    <div class="menu-demo__examples">
      <section class="menu-demo__example">
        <h3 class="ui-label">A menu button</h3>
        <button class="ui-button" type="button" data-trigger="actions">Actions</button>
        <p class="ui-note">Icons, shortcuts, sections, a disabled and a danger item. ↓ or ↑ on the button, typing, Escape, Tab.</p>
      </section>
      <section class="menu-demo__example">
        <h3 class="ui-label">Check and radio items</h3>
        <button class="ui-button" type="button" data-trigger="view">View</button>
        <p class="ui-note">They keep the menu open; their state is the demo's (<code>update({ items })</code>).</p>
      </section>
      <section class="menu-demo__example">
        <h3 class="ui-label">A submenu</h3>
        <button class="ui-button" type="button" data-trigger="share">Share</button>
        <p class="ui-note">A <code>SubmenuItem</code>, with a detail and one nested more. →, Enter or a click opens it, ← or Escape closes it.</p>
      </section>
      <section class="menu-demo__example">
        <h3 class="ui-label">Item menus</h3>
        <button class="ui-button" type="button" data-trigger="apps">Apps</button>
        <p class="ui-note">An item that opens an app and has a menu of its own (<code>menu</code>): its ⋯, → or Shift+F10 opens it; a click on the item still opens the app.</p>
      </section>
      <section class="menu-demo__example">
        <h3 class="ui-label">A theme</h3>
        <button class="ui-button" type="button" data-trigger="theme">Columns</button>
        <p class="ui-note"><code>createMenuTheme({ … })</code>: checkboxes of two-color icons, rounder.</p>
      </section>
      <section class="menu-demo__example">
        <h3 class="ui-label">Own rendering</h3>
        <button class="ui-button" type="button" data-trigger="own">Own</button>
        <p class="ui-note">Headless: <code>createMenu()</code>, the demo renders the items (<code>demo.css</code>).</p>
      </section>
      <section class="menu-demo__example">
        <h3 class="ui-label">At the end</h3>
        <button class="ui-button menu-demo__icon-button" type="button" aria-label="More" data-trigger="more">${DOTS_ICON}</button>
        <p class="ui-note"><code>placement: 'bottom-end'</code>.</p>
      </section>
    </div>
    <section class="menu-demo__example">
      <h3 class="ui-label">A context menu</h3>
      <div class="menu-demo__area" tabindex="0" data-area>Right click here, or focus it and press the context menu key or Shift+F10.</div>
      <p class="ui-note"><code>openAt(x, y)</code>: at the pointer, from the keyboard at the area's corner.</p>
    </section>
    <output class="ui-result" data-log>–</output>
  </div>`;

    const log = this.querySelector<HTMLOutputElement>('[data-log]')!;
    const chosen = (entry: Entry) => {
      log.textContent = `Chosen: ${entry.label}`;
    };

    const say = (text: string) => () => {
      log.textContent = `Chosen: ${text}`;
    };

    this.querySelector<SwitchElement>('[data-sheets]')!.addEventListener('change', (event) => {
      const sheet = (event.target as SwitchElement).checked;

      for (const menu of this.#popupMenus) {
        menu.update({ sheet });
      }
    });

    this.#popupMenu({
      triggerElement: this.#trigger('actions'),
      items: [
        { label: 'Edit', icon: EDIT_ICON, shortcut: 'E', onSelect: say('Edit') },
        { label: 'Duplicate', icon: COPY_ICON, shortcut: 'D', onSelect: say('Duplicate') },
        { label: 'Rename', onSelect: say('Rename') },
        {
          label: 'Organize',
          items: [
            { label: 'Archive', disabled: true },
            { label: 'Move to…', onSelect: say('Move to…') },
          ],
        },
        { items: [{ label: 'Delete', icon: TRASH_ICON, danger: true, onSelect: say('Delete') }] },
      ],
    });

    const view = this.#popupMenu({ triggerElement: this.#trigger('view'), items: this.#viewItems(() => update()) });

    const update = () => {
      view.update({ items: this.#viewItems(update) });
      log.textContent = `Density: ${this.#density}; shown: ${[...this.#checks].join(', ') || 'nothing'}`;
    };

    this.#popupMenu({
      triggerElement: this.#trigger('share'),
      items: [
        { label: 'Copy link', icon: COPY_ICON, onSelect: say('Copy link') },
        { label: 'Send by email', onSelect: say('Send by email') },
        {
          items: [
            {
              label: 'Export as',
              detail: 'PDF',
              submenu: [
                { label: 'PDF', onSelect: say('PDF') },
                { label: 'CSV', onSelect: say('CSV') },
                {
                  label: 'More formats',
                  submenu: [
                    { label: 'Excel', onSelect: say('Excel') },
                    { label: 'XML', onSelect: say('XML') },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });

    const appMenu = (app: string): MenuEntry[] => [
      { label: 'Open in a new tab', onSelect: say(`${app}: Open in a new tab`) },
      { label: 'Pin', onSelect: say(`${app}: Pin`) },
      { items: [{ label: 'Close', danger: true, onSelect: say(`${app}: Close`) }] },
    ];

    this.#popupMenu({
      triggerElement: this.#trigger('apps'),
      items: ['Human Resources', 'Time Tracker', 'Board Manager'].map((app) => ({
        label: app,
        onSelect: say(`Open ${app}`),
        menu: appMenu(app),
      })),
    });

    const columns = this.#popupMenu({
      triggerElement: this.#trigger('theme'),
      items: this.#columnItems(() => columns),
      theme: createMenuTheme({
        borderRadius: '8px',
        itemBorderRadius: '6px',
        itemActiveBackgroundColor: 'light-dark(#e3fafc, #0b3a40)',
        itemFocusRingColor: 'light-dark(#0b7285, #66d9e8)',
        checkboxMarkIcon: BOX_TICK,
        checkboxMarkColor: 'light-dark(#fff, #111)',
        checkboxMarkSecondaryIcon: BOX_FILLED,
        checkboxMarkSecondaryColor: 'light-dark(#0b7285, #66d9e8)',
        checkboxMarkUncheckedIcon: BOX_EMPTY,
        checkboxMarkUncheckedColor: 'light-dark(#adb5bd, #5c5f66)',
      }),
    });

    this.#popupMenu({
      triggerElement: this.#trigger('more'),
      placement: 'bottom-end',
      items: [
        { label: 'Settings', onSelect: say('Settings') },
        { label: 'Help', onSelect: say('Help') },
        { label: 'About', onSelect: say('About') },
      ],
    });

    // The headless example: the submenu first, the parent's `submenu` returns it.
    const own = this.#menu(this.#trigger('own'), {
      items: [
        { id: 'link', label: 'Copy link' },
        { id: 'email', label: 'Send by email' },
        { id: 'export', label: 'Export as', group: 'export', submenu: true },
        { id: 'delete', label: 'Delete', group: 'danger', danger: true },
      ],
      submenu: (entry) => (entry.submenu === true ? ownExport : undefined),
      onSelect: chosen,
    });

    const ownExport = this.#menu(undefined, {
      parent: own,
      items: [
        { id: 'pdf', label: 'PDF' },
        { id: 'csv', label: 'CSV' },
      ],
      onSelect: chosen,
    });

    const area = this.querySelector<HTMLElement>('[data-area]')!;

    const context = this.#popupMenu({
      items: [
        { label: 'Cut', shortcut: 'Ctrl X', onSelect: say('Cut') },
        { label: 'Copy', shortcut: 'Ctrl C', onSelect: say('Copy') },
        { label: 'Paste', shortcut: 'Ctrl V', disabled: true },
        { items: [{ label: 'Select all', shortcut: 'Ctrl A', onSelect: say('Select all') }] },
      ],
      returnFocus: () => area,
    });

    area.addEventListener('contextmenu', (event) => {
      event.preventDefault();

      // The ContextMenu key fires it too, without a pointer position: at the area's corner, at the first item.
      if (event.button === 2) {
        context.openAt(event.clientX, event.clientY);
      } else {
        const box = area.getBoundingClientRect();

        context.openAt(box.left + 8, box.top + 8, 'first');
      }
    });

    area.addEventListener('keydown', (event) => {
      if (event.key === 'F10' && event.shiftKey) {
        event.preventDefault();

        const box = area.getBoundingClientRect();

        context.openAt(box.left + 8, box.top + 8, 'first');
      }
    });
  }

  // A popup menu of the library, in a container of its own (its popup and its submenus' popups).
  #popupMenu(config: Omit<PopupMenuConfig, 'container'>): PopupMenu {
    const container = document.createElement('div');

    this.querySelector('.menu-demo')!.append(container);

    const menu = createPopupMenu({ ...config, container });

    this.#popupMenus.push(menu);

    return menu;
  }

  #trigger(name: string): HTMLElement {
    return this.querySelector<HTMLElement>(`[data-trigger="${name}"]`)!;
  }

  // A menu of the demo: its popup after the menus' (a submenu's is not inside its parent's: its keys and clicks would
  // reach the parent), rendered by a subscription, so `menu` is there when the handlers are made.
  #menu(
    trigger: HTMLElement | undefined,
    settings: {
      items: readonly Entry[];
      onSelect: (entry: Entry) => void;
      keepOpen?: (entry: Entry) => boolean;
      submenu?: (entry: Entry) => MenuHandle | undefined;
      placement?: MenuPlacement;
      returnFocus?: () => HTMLElement | null;
      parent?: MenuHandle;
      isChecked?: (entry: Entry) => boolean;
    },
  ): Menu<Entry> {
    const { isChecked = () => false, ...menuSettings } = settings;
    const popup = document.createElement('div');

    popup.className = 'menu-demo__popup';
    this.querySelector('.menu-demo')!.append(popup);

    const menu = createMenu<Entry>({
      ...menuSettings,
      ...(trigger === undefined ? {} : { triggerElement: trigger }),
      popupContainer: popup,
      getLabel: (entry) => entry.label,
      isDisabled: (entry) => entry.disabled === true,
    });

    popup.addEventListener('pointerleave', () => menu.highlight(-1));
    menu.subscribe((state) => renderMenu(popup, state, menu, isChecked));
    renderMenu(popup, menu.state, menu, isChecked);
    this.#menus.push(menu);

    return menu;
  }

  // The view menu's items from the demo's state: a choice changes it, then `changed` gives the menu new items.
  #viewItems(changed: () => void): MenuEntry[] {
    return [
      {
        label: 'Density',
        items: ['compact', 'normal', 'comfortable'].map((id) => ({
          label: id[0]!.toUpperCase() + id.slice(1),
          kind: 'radio' as const,
          checked: this.#density === id,
          onSelect: () => {
            this.#density = id;
            changed();
          },
        })),
      },
      {
        items: ['grid', 'totals'].map((id) => ({
          label: `Show ${id}`,
          kind: 'checkbox' as const,
          checked: this.#checks.has(id),
          onSelect: () => {
            this.#toggle(this.#checks, id);
            changed();
          },
        })),
      },
    ];
  }

  #columnItems(menu: () => PopupMenu): MenuEntry[] {
    return ['name', 'size', 'date', 'owner'].map((id) => ({
      label: id[0]!.toUpperCase() + id.slice(1),
      kind: 'checkbox' as const,
      checked: this.#columns.has(id),
      onSelect: () => {
        this.#toggle(this.#columns, id);
        menu().update({ items: this.#columnItems(menu) });
      },
    }));
  }

  #toggle(set: Set<string>, id: string): void {
    if (set.has(id)) {
      set.delete(id);
    } else {
      set.add(id);
    }
  }
}

// The client's rendering: an element per item with the menu's id, its role, the highlight, a line between groups.
function renderMenu(
  popup: HTMLElement,
  state: MenuState<Entry>,
  menu: Menu<Entry>,
  isChecked: (entry: Entry) => boolean,
): void {
  const children: HTMLElement[] = [];

  state.items.forEach((entry, index) => {
    if (index > 0 && entry.group !== state.items[index - 1]!.group) {
      children.push(element('div', 'menu-demo__separator', { role: 'separator' }));
    }

    const role = entry.kind === 'check' ? 'menuitemcheckbox' : entry.kind === 'radio' ? 'menuitemradio' : 'menuitem';
    const item = element('div', 'menu-demo__item', { id: state.itemId(index), role });
    const check = element('span', 'menu-demo__check', { 'aria-hidden': 'true' });
    const label = element('span', 'menu-demo__label', {});
    const end = element('span', 'menu-demo__end', { 'aria-hidden': 'true' });

    label.textContent = entry.label;
    item.toggleAttribute('data-active', index === state.activeIndex);
    item.toggleAttribute('data-danger', entry.danger === true);

    if (entry.kind !== undefined) {
      const checked = isChecked(entry);

      item.setAttribute('aria-checked', String(checked));
      check.innerHTML = checked ? CHECK_ICON : '';
    }

    if (entry.submenu === true) {
      item.setAttribute('aria-haspopup', 'menu');
      item.setAttribute('aria-expanded', String(state.submenuIndex === index));
      end.innerHTML = CHEVRON_RIGHT_ICON;
    } else {
      end.textContent = entry.shortcut ?? '';
    }

    if (state.isDisabled(entry)) {
      item.setAttribute('aria-disabled', 'true');
    }

    item.append(check, label, end);
    item.addEventListener('pointermove', () => menu.highlight(index));
    item.addEventListener('click', () => menu.select(index));
    children.push(item);
  });

  popup.replaceChildren(...children);
}

function element(tag: string, className: string, attributes: Record<string, string>): HTMLElement {
  const result = document.createElement(tag);

  result.className = className;

  for (const [name, value] of Object.entries(attributes)) {
    result.setAttribute(name, value);
  }

  return result;
}
