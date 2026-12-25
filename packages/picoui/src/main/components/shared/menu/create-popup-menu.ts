import type {
  Menu,
  MenuConfig,
  MenuEntry,
  MenuHandle,
  MenuItem,
  MenuState,
  SubmenuItem,
} from '../../../api/common/menu.js';
import { defaultTheme } from '../../../themes/default.js';
import { contentElementOf, iconElementOf } from '../app-content.js';
import { createLocalizer } from '../texts.js';
import { createMenu } from './create-menu.js';
import type { MenuHeader } from './menu-header.js';
import { headerOf, menuHeaderSlot } from './menu-header.js';
import { adoptSheet } from './placement.js';
import { getPopupTheme } from './popup-styles.js';
import type { PopupMenu, PopupMenuConfig, PopupMenuSettings } from './types.js';

export { createPopupMenu };

// A phone: a narrow window with a touch screen. There a menu is a sheet at the bottom of the window.
const phoneQuery = '(max-width: 37.5em) and (pointer: coarse)';

// A row of the core menu: an item, its section (a line where it changes) and the section's heading. `back`: a child
// sheet's first entry, back to its parent (the label of the item that opened it).
type Row = {
  readonly item: MenuItem | SubmenuItem;
  readonly section: number;
  readonly sectionLabel: string | undefined;
  readonly back?: string;
  /** Of the first row: the menu's header, above it. */
  readonly header?: MenuHeader;
};

// What every menu of the popup menu renders with: sheets or not, and the library's texts.
type RenderContext = {
  readonly sheet: () => boolean;
  readonly text: ReturnType<typeof createLocalizer>;
};

// A menu of the popup and what it owns: its children (the submenus and the item menus, by row), and its listener on
// the popup.
type MenuNode = {
  readonly menu: Menu<Row>;
  readonly popup: HTMLElement;
  readonly children: Map<Row, MenuNode>;
  readonly destroy: () => void;
};

/**
 * The library's popup menu: the items of `MenuEntry`s (actions, checkbox and radio items, submenus, sections), the
 * look from the theme. It creates its popup and its submenus' popups in the client's container, siblings in the order
 * they are made, and removes them with itself.
 */
function createPopupMenu(config: PopupMenuConfig): PopupMenu {
  const {
    container,
    triggerElement,
    anchorElement,
    theme = defaultTheme,
    items,
    i18n,
    sheet,
    ...settings
  } = config;

  const look = getPopupTheme(theme);
  let entries = items;

  // Without the setting, a phone has sheets: followed while the menu lives (a window made narrower, a tablet turned).
  const phone = matchMedia(phoneQuery);
  let automatic = sheet === undefined;
  let sheets = sheet ?? phone.matches;

  const followPhone = () => {
    if (automatic && phone.matches !== sheets) {
      sheets = phone.matches;
      rebuild();
    }
  };

  phone.addEventListener('change', followPhone);

  // The texts are read on each render (the adapter's language at that time).
  const context: RenderContext = {
    sheet: () => sheets,
    text: (key, params) => createLocalizer(i18n)(key, params),
  };

  // The menu's own popup, the first child of the container.
  const rootPopup = document.createElement('div');

  container.append(rootPopup);

  const root = build(
    items,
    rootPopup,
    undefined,
    {
      ...settings,
      ...(triggerElement === undefined ? {} : { triggerElement }),
      ...(anchorElement === undefined ? {} : { anchorElement }),
    },
  );

  buildSubmenus(root);

  // A menu of rows with its look, rendered on every change.
  function build(
    menuEntries: readonly MenuEntry[],
    popup: HTMLElement,
    back: string | undefined,
    extra: Omit<Partial<MenuConfig<Row>>, 'items'>,
  ): MenuNode {
    let node: MenuNode | undefined;

    const menu = createMenu<Row>({
      ...extra,
      popupContainer: popup,
      items: rowsWithBack(menuEntries, back),
      getLabel: (row) => labelOf(row, context),
      isDisabled: (row) => row.item.disabled === true,
      keepOpen: (row) =>
        row.back !== undefined
        || (isMenuItem(row.item) && (row.item.kind === 'checkbox' || row.item.kind === 'radio')),
      submenu: (row): MenuHandle | undefined => (isMenuItem(row.item) ? undefined : node?.children.get(row)?.menu),
      itemMenu: (row): MenuHandle | undefined => (isMenuItem(row.item) ? node?.children.get(row)?.menu : undefined),
      onSelect: (row) => {
        if (row.back !== undefined) {
          menu.close(true);
        } else if (isMenuItem(row.item)) {
          row.item.onSelect?.();
        }
      },
    });

    const onPointerLeave = () => menu.highlight(-1);

    node = {
      menu,
      popup,
      children: new Map(),
      destroy: () => {
        popup.removeEventListener('pointerleave', onPointerLeave);
        menu.destroy();
      },
    };

    adoptSheet(popup, look.sheet);
    popup.classList.add('menu-popup');
    popup.toggleAttribute('data-child', extra.parent !== undefined);
    popup.dataset['theme'] = String(look.number);
    popup.addEventListener('pointerleave', onPointerLeave);
    menu.subscribe((state) => renderPopup(popup, state, menu, context));
    renderPopup(popup, menu.state, menu, context);

    return node;
  }

  // Each submenu item's submenu and each item's own menu, with its own popup after the others, and theirs in turn.
  function buildSubmenus(node: MenuNode): void {
    for (const row of node.menu.state.items) {
      const childEntries = row.back === undefined && isMenuItem(row.item) ? row.item.menu : undefined;
      const submenuEntries = row.back === undefined && !isMenuItem(row.item) ? row.item.submenu : undefined;
      const entriesOfChild = childEntries ?? submenuEntries;

      if (entriesOfChild === undefined) {
        continue;
      }

      // A sibling of the others in the container, never inside its parent's popup (its keys and clicks would reach it).
      const popup = document.createElement('div');

      container.append(popup);

      const child = build(entriesOfChild, popup, row.item.label, { parent: node.menu });

      node.children.set(row, child);
      buildSubmenus(child);
    }
  }

  function destroySubmenus(node: MenuNode): void {
    for (const child of node.children.values()) {
      destroySubmenus(child);
      child.destroy();
      child.popup.remove();
    }

    node.children.clear();
  }

  // A sheet's rows: the entry back to its parent first.
  function rowsWithBack(menuEntries: readonly MenuEntry[], back: string | undefined): readonly Row[] {
    const rows = rowsOf(menuEntries);

    return sheets && back !== undefined
      ? [{ item: { label: back }, section: -1, sectionLabel: undefined, back }, ...rows]
      : rows;
  }

  // New entries, or sheets switched: the rows and the children are built again (the core closes an open child).
  function rebuild(): void {
    root.menu.update({ items: rowsWithBack(entries, undefined) });
    destroySubmenus(root);
    buildSubmenus(root);
  }

  return {
    open: (at) => root.menu.open(at),

    // A sheet is not at the point: the core's inline place goes (its `position: fixed` stays).
    openAt: (x, y, at) => {
      root.menu.openAt(x, y, at);

      if (sheets) {
        rootPopup.style.removeProperty('left');
        rootPopup.style.removeProperty('top');
      }
    },

    close: (returnFocus) => root.menu.close(returnFocus),
    toggle: () => root.menu.toggle(),

    update(changes: Partial<PopupMenuSettings>) {
      const { items: newItems, sheet: newSheet, ...rest } = changes;

      const sheetChanged = newSheet !== undefined && newSheet !== sheets;

      root.menu.update(rest);

      automatic &&= newSheet === undefined;

      if (newItems !== undefined || sheetChanged) {
        entries = newItems ?? entries;
        sheets = newSheet ?? sheets;
        rebuild();
      }
    },

    destroy() {
      phone.removeEventListener('change', followPhone);
      destroySubmenus(root);
      root.destroy();
      rootPopup.remove();
    },
  };
}

// The entries as rows: a section's items, and items next to each other without a section, are one section each.
function rowsOf(entries: readonly MenuEntry[]): readonly Row[] {
  const rows: Row[] = [];
  let section = -1;
  let loose = false;

  for (const entry of entries) {
    if ('items' in entry) {
      section += 1;
      loose = false;
      rows.push(...entry.items.map((item) => ({ item, section, sectionLabel: entry.label })));
      continue;
    }

    if (!loose) {
      section += 1;
      loose = true;
    }

    rows.push({ item: entry, section, sectionLabel: undefined });
  }

  const header = headerOf(entries);

  return header === undefined ? rows : rows.map((row, index) => (index === 0 ? { ...row, header } : row));
}

// A row's text: an item's label, or the entry back to the parent ("Back to …").
function labelOf(row: Row, context: RenderContext): string {
  return row.back === undefined ? row.item.label : context.text('menuBackTo', { menu: row.back });
}

function isMenuItem(item: MenuItem | SubmenuItem): item is MenuItem {
  return !('submenu' in item);
}

// The popup's items: a line between sections, a section's heading (a group with its label), each item with the menu's
// id, its role, the highlight; a pointer over an item highlights it, a click chooses it.
function renderPopup(popup: HTMLElement, state: MenuState<Row>, menu: Menu<Row>, context: RenderContext): void {
  const rows = state.items;
  const marks = rows.some((row) => isMenuItem(row.item) && row.item.kind !== undefined && row.item.kind !== 'action');
  const icons = rows.some((row) => row.item.icon !== undefined);
  const previousItems = new Map([...popup.querySelectorAll('.menu-popup__item')].map((each) => [each.id, each]));

  const children: HTMLElement[] = [];
  let parent: HTMLElement | undefined;

  popup.toggleAttribute('data-marks', marks);
  popup.toggleAttribute('data-icons', icons);
  popup.toggleAttribute('data-sheet', context.sheet());
  // For a host whose shadow root has the container: the popups as parts (`::part(menu)`, `::part(submenu)`). A sheet
  // is a part of its own (`::part(sheet)`): a host's look of its popups (their place, their corners) is not a sheet's.
  popup.setAttribute('part', context.sheet() ? 'sheet' : popup.hasAttribute('data-child') ? 'menu submenu' : 'menu');
  // A sheet under its open child: hidden meanwhile.
  popup.toggleAttribute('data-covered', context.sheet() && state.submenuIndex >= 0);

  const header = rows[0]?.header;

  if (header === undefined) {
    popup.removeAttribute('aria-label');
  } else {
    const headerElement = element('div', 'menu-popup__header', {});
    const slot = document.createElement('slot');

    slot.name = menuHeaderSlot;
    headerElement.append(slot);
    children.push(headerElement);
    popup.setAttribute('aria-label', header.label);
  }

  rows.forEach((row, index) => {
    if (index === 0 || row.section !== rows[index - 1]!.section) {
      if (index > 0) {
        children.push(element('div', 'menu-popup__separator', { role: 'separator' }));
      }

      parent = undefined;

      if (row.sectionLabel !== undefined) {
        const labelId = `${state.itemId(index)}-section`;
        const heading = element('div', 'menu-popup__section-label', { id: labelId });

        heading.textContent = row.sectionLabel;
        parent = element('div', 'menu-popup__section', { role: 'group', 'aria-labelledby': labelId });
        parent.append(heading);
        children.push(parent);
      }
    }

    const item = renderItem(row, index, state, menu, context, marks, icons, previousItems.get(state.itemId(index)));

    item.addEventListener('pointermove', () => menu.highlight(index));
    item.addEventListener('click', () => menu.select(index));

    if (parent === undefined) {
      children.push(item);
    } else {
      parent.append(item);
    }
  });

  popup.replaceChildren(...children);
}

function renderItem(
  row: Row,
  index: number,
  state: MenuState<Row>,
  menu: Menu<Row>,
  context: RenderContext,
  marks: boolean,
  icons: boolean,
  previous: Element | undefined,
): HTMLElement {
  const { item } = row;
  const kind = isMenuItem(item) ? item.kind ?? 'action' : 'action';
  const role = kind === 'checkbox' ? 'menuitemcheckbox' : kind === 'radio' ? 'menuitemradio' : 'menuitem';
  const result = element('div', 'menu-popup__item', { id: state.itemId(index), role });
  const label = element('span', 'menu-popup__label', {});
  const end = element('span', 'menu-popup__end', { 'aria-hidden': 'true' });

  result.toggleAttribute('data-active', index === state.activeIndex);
  label.textContent = labelOf(row, context);

  // The entry back to the parent sheet: an arrow back before its text.
  if (row.back !== undefined) {
    result.toggleAttribute('data-back', true);
    label.prepend(element('span', 'menu-popup__back-icon', { 'aria-hidden': 'true' }));
  }

  if (marks) {
    result.append(element('span', 'menu-popup__mark', { 'aria-hidden': 'true' }));
  }

  if (icons) {
    const previousIcon = previous?.querySelector('.menu-popup__icon:not([data-empty])') ?? undefined;
    // A framework's icon is only rendered once the menu opens.
    const isShown = typeof item.icon === 'string' || state.open || previousIcon !== undefined;

    // An item without an icon keeps the room of one: the labels stay aligned.
    result.append(
      item.icon === undefined || !isShown
        ? element('span', 'menu-popup__icon', { 'aria-hidden': 'true', 'data-empty': '' })
        : iconElementOf(item.icon, 'menu-popup__icon', { previous: previousIcon }),
    );
  }

  if (item.detail !== undefined) {
    const detail = element('span', 'menu-popup__detail', {});

    detail.textContent = item.detail;
    end.append(detail);
  }

  if (isMenuItem(item)) {
    if (kind !== 'action') {
      result.setAttribute('aria-checked', String(item.checked === true));
    }

    if (item.danger === true) {
      result.toggleAttribute('data-danger', true);
    }

    if (item.shortcut !== undefined) {
      const shortcut = element('kbd', 'menu-popup__shortcut', {});

      shortcut.textContent = item.shortcut;
      end.append(shortcut);
    }

    // Its own menu: the ⋯ opens it, without choosing the item (a `span`: no button inside a menu item).
    if (item.menu !== undefined) {
      const button = element('span', 'menu-popup__item-menu-button', {});

      button.addEventListener('click', (event) => {
        event.stopPropagation();
        menu.toggleItemMenu(index);
      });

      result.toggleAttribute('data-item-menu-open', state.submenuIndex === index);
      end.append(button);
    }
  } else {
    result.setAttribute('aria-haspopup', 'menu');
    result.setAttribute('aria-expanded', String(state.submenuIndex === index));
    end.append(element('span', 'menu-popup__arrow', {}));
  }

  if (item.disabled === true) {
    result.setAttribute('aria-disabled', 'true');
  }

  if (item.description !== undefined || item.content !== undefined) {
    result.setAttribute('aria-label', item.label);
  }

  if (item.description !== undefined) {
    result.setAttribute('aria-description', item.description);
  }

  result.append(textOf(item, label, state.open, previous), end);

  return result;
}

// What an item shows as its text: the app's content, else the label, with its description below it. With either of
// them the item is named by its label alone.
function textOf(
  item: MenuItem | SubmenuItem,
  label: HTMLElement,
  isOpen: boolean,
  previous: Element | undefined,
): HTMLElement {
  const previousContent = previous?.querySelector('.menu-popup__content') ?? undefined;

  // Only rendered once the menu opens, as a framework's icon.
  if (item.content !== undefined && (isOpen || previousContent !== undefined)) {
    return contentElementOf(item.content, 'menu-popup__content', { previous: previousContent });
  }

  if (item.description === undefined) {
    return label;
  }

  const text = element('span', 'menu-popup__text', {});
  const description = element('span', 'menu-popup__description', {});

  description.textContent = item.description;
  text.append(label, description);

  return text;
}

function element(tag: string, className: string, attributes: Readonly<Record<string, string>>): HTMLElement {
  const result = document.createElement(tag);

  result.className = className;

  for (const [name, value] of Object.entries(attributes)) {
    result.setAttribute(name, value);
  }

  return result;
}
