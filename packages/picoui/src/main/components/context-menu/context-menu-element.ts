import type { MenuEntry } from '../../api/menu.js';
import { createPopupMenu } from '../shared/menu/create-popup-menu.js';
import type { PopupMenu } from '../shared/menu/types.js';
import { menuThemeOf } from '../shared/menu-theme.js';
import { UiConfigLink } from '../shared/ui-config.js';
import { askUiConfig } from '../shared/ui-context.js';

export { ContextMenuElement };

// From the keyboard, the menu opens this far inside the focused element's top start corner.
const CORNER_OFFSET = 8;

// The element adds no box of its own: its content keeps its layout.
const CONTEXT_MENU_CSS = ':host { display: contents; }';

// One stylesheet for every context menu, made on first use (not on import: no DOM on the server).
let styleSheet: CSSStyleSheet | undefined;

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
class ContextMenuElement extends HTMLElement {
  static readonly observedAttributes = ['disabled'];

  readonly #link: UiConfigLink;

  readonly #container: HTMLDivElement;

  #menu: PopupMenu;

  #items: readonly MenuEntry[] = [];

  constructor() {
    super();

    this.#link = new UiConfigLink({ config: () => this.#rebuild(), texts: () => this.#rebuild() });

    const root = this.attachShadow({ mode: 'open' });

    if (styleSheet === undefined) {
      styleSheet = new CSSStyleSheet();
      styleSheet.replaceSync(CONTEXT_MENU_CSS);
    }

    root.adoptedStyleSheets = [styleSheet];
    this.#container = document.createElement('div');
    root.append(document.createElement('slot'), this.#container);
    this.#menu = this.#createMenu();

    this.addEventListener('contextmenu', (event) => this.#onContextMenu(event));

    this.addEventListener('keydown', (event) => {
      if (event.key === 'F10' && event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey) {
        this.#open(event, undefined);
      }
    });
  }

  /** The menu's entries (`MenuEntry`); none by default (the browser's own menu shows). A change applies at once. */
  get items(): readonly MenuEntry[] {
    return this.#items;
  }

  set items(items: readonly MenuEntry[]) {
    this.#items = items;
    this.#menu.update({ items });
  }

  /** A disabled context menu does not open (the browser's own shows); an open one closes. */
  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }

  set disabled(value: boolean) {
    this.toggleAttribute('disabled', Boolean(value));
  }

  connectedCallback(): void {
    this.#link.connect(this);
  }

  disconnectedCallback(): void {
    this.#link.disconnect();
    this.#menu.close(false);
  }

  /** Internal: asks the provider again. */
  [askUiConfig](): void {
    this.#link.ask();
  }

  attributeChangedCallback(): void {
    if (this.disabled) {
      this.#menu.close(false);
    }
  }

  // A right click has a pointer (`button` 2); the ContextMenu key fires it too, without one: at the corner.
  #onContextMenu(event: MouseEvent): void {
    this.#open(event, event.button === 2 ? { x: event.clientX, y: event.clientY } : undefined);
  }

  #open(event: Event, point: { x: number; y: number } | undefined): void {
    if (event.defaultPrevented || this.disabled || this.#items.length === 0) {
      return;
    }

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

  // A provider's new theme or adapter: the menu made anew (it takes both only when made).
  #rebuild(): void {
    this.#menu.destroy();
    this.#menu = this.#createMenu();
  }

  #createMenu(): PopupMenu {
    return createPopupMenu({
      container: this.#container,
      items: this.#items,
      theme: menuThemeOf(this.#link.theme),
      i18n: this.#link.i18n,
    });
  }
}
