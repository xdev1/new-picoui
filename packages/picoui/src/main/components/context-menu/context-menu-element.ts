import type { MenuEntry } from '../../api/menu.js';
import { component, createHost } from '../shared/component.js';
import { createPopupMenu } from '../shared/menu/create-popup-menu.js';
import type { PopupMenu } from '../shared/menu/types.js';
import { menuThemeOf } from '../shared/menu-theme.js';
import { themedStyles } from '../shared/stylesheet.js';

export { ContextMenuElement };

// From the keyboard, the menu opens this far inside the focused element's top start corner.
const CORNER_OFFSET = 8;

// The element adds no box of its own: its content keeps its layout.
const contextMenuCss = ':host { display: contents; } :host([hidden]) { display: none; }';

/**
 * A context menu of its content (the area it wraps): a right click inside opens it at the pointer, the ContextMenu
 * key or Shift+F10 at the focused element's corner, at its first item; the browser's own menu is suppressed. Its
 * entries are `items` (`MenuEntry`, the menu button's). Without items, or disabled, the browser's own menu shows.
 *
 * Entries per clicked element: the app's own `contextmenu` listener on it runs first and sets `items`. A
 * `contextmenu` that is canceled already (an inner context menu's) opens nothing: the innermost menu wins.
 *
 * The app registers it under a tag of its choice; its adapter and theme come from the nearest
 * `AppRootElement`:
 * ```html
 * <app-context-menu><div class="file-list">…</div></app-context-menu>
 * ```
 */
class ContextMenuElement extends component({
  description:
    'A context menu of its content: a right click inside opens it at the pointer, the ContextMenu key or Shift+F10 at the focused element\'s corner.',
  props: {
    items: {
      type: Array,
      default: [] as readonly MenuEntry[],
      description:
        'The menu\'s entries (the menu button\'s); none: the browser\'s own menu shows. Per clicked element: the app\'s `contextmenu` listener on it sets them.',
    },
    disabled: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'Whether it does not open (the browser\'s own menu shows); an open one closes.',
    },
  },
  styles: themedStyles(contextMenuCss),
  slots: {
    '': 'The area whose context menu it is; no box of its own.',
  },
  parts: {
    menu: 'Every popup of its menu.',
    submenu: 'A submenu\'s or an item menu\'s popup (also a `menu`).',
  },
}) {
  readonly #host = createHost(this);

  readonly #container: HTMLDivElement;

  #menu: PopupMenu;

  // The provider's theme, adapter and language the menu was made with (it takes them only when made), and the
  // items it was given last.
  #menuConfig: readonly unknown[];

  #menuItems: readonly MenuEntry[];

  constructor() {
    super();

    this.#container = document.createElement('div');
    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(document.createElement('slot'), this.#container);
    this.#menuConfig = this.#configOfMenu();
    this.#menuItems = this.items;
    this.#menu = this.#createMenu();

    this.addEventListener('contextmenu', (event) => this.#onContextMenu(event));

    this.addEventListener('keydown', (event) => {
      if (event.key === 'F10' && event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey) {
        this.#open(event, undefined);
      }
    });

    this.#host.addController({
      hostDisconnected: () => this.#menu.close(false),
      hostUpdate: () => {
        this.#syncMenu();

        if (this.disabled) {
          this.#menu.close(false);
        }
      },
    });
  }

  // A right click has a pointer (`button` 2); the ContextMenu key fires it too, without one: at the corner.
  #onContextMenu(event: MouseEvent): void {
    this.#open(event, event.button === 2 ? { x: event.clientX, y: event.clientY } : undefined);
  }

  #open(event: Event, point: { x: number; y: number } | undefined): void {
    if (event.defaultPrevented || this.disabled || this.items.length === 0) {
      return;
    }

    // The items an app's listener set on the way, at once.
    this.#syncMenu();

    event.preventDefault();

    if (point !== undefined) {
      this.#menu.openAt(point.x, point.y);

      return;
    }

    const target = event.composedPath()[0];
    const box = (target instanceof Element ? target : this).getBoundingClientRect();
    const rtl = getComputedStyle(this).direction === 'rtl';

    this.#menu.openAt(rtl ? box.right - CORNER_OFFSET : box.left + CORNER_OFFSET, box.top + CORNER_OFFSET, 'first');
  }

  #configOfMenu(): readonly unknown[] {
    return [this.#host.theme, this.#host.i18n, this.#host.i18n?.currentLocale()];
  }

  // The menu made anew for another theme, adapter or language, else given new items.
  #syncMenu(): void {
    const config = this.#configOfMenu();

    if (config.some((each, index) => each !== this.#menuConfig[index])) {
      this.#menuConfig = config;
      this.#menuItems = this.items;
      this.#menu.destroy();
      this.#menu = this.#createMenu();
    } else if (this.items !== this.#menuItems) {
      this.#menuItems = this.items;
      this.#menu.update({ items: this.items });
    }
  }

  #createMenu(): PopupMenu {
    return createPopupMenu({
      container: this.#container,
      items: this.items,
      theme: menuThemeOf(this.#host.theme),
      i18n: this.#host.i18n,
    });
  }
}
