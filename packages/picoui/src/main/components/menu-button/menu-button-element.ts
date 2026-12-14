import type { MenuEntry, MenuPlacement } from '../../api/menu.js';
import type { ButtonSize, ButtonVariant } from '../../index.js';
import { BUTTON_SIZES, BUTTON_VARIANTS } from '../button/button-element.js';
import { checkedValue, enumAttribute } from '../shared/attributes.js';
import { menuButtonStyleSheet } from '../shared/button-styles.js';
import { createPopupMenu } from '../shared/menu/create-popup-menu.js';
import type { PopupMenu } from '../shared/menu/types.js';
import { menuThemeOf } from '../shared/menu-theme.js';
import { UiConfigLink } from '../shared/ui-config.js';
import { askUiConfig } from '../shared/ui-context.js';
import { constant } from '../shared/utils.js';

export { MenuButtonElement };

const PLACEMENTS = constant(
  [
    'bottom-start',
    'bottom-end',
    'top-start',
    'top-end',
    'right-start',
    'right-end',
  ] as const satisfies readonly MenuPlacement[],
);

const CHEVRON_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6l6 -6"/></svg>';

/**
 * A menu button: the button's look (`variant`, `size`, `disabled`; its content the element's) with a chevron at its
 * end; a click, Enter, Space or ↓ opens its menu (the popup menu (`../shared/menu/`)), ↑ at its last item. The menu's entries are
 * `items` (`MenuEntry`: actions with their `onSelect`, checkbox and radio items, sections, submenus), placed
 * by `placement`. Not form-associated: it submits nothing.
 *
 * Its parts: `button`, `menu` (every popup of its menu) and `submenu` (a submenu's or an item menu's popup).
 *
 * The app registers it under a tag of its choice; its adapter and theme come from the nearest
 * `AppRootElement` (none: English, the default theme):
 * ```ts
 * customElements.define('app-menu-button', MenuButtonElement);
 * ```
 */
class MenuButtonElement extends HTMLElement {
  static readonly observedAttributes = ['disabled', 'placement', 'aria-label'];

  readonly #link: UiConfigLink;

  readonly #button: HTMLButtonElement;

  readonly #container: HTMLDivElement;

  #sheet: CSSStyleSheet;

  #menu: PopupMenu;

  #items: readonly MenuEntry[] = [];

  constructor() {
    super();

    this.#link = new UiConfigLink({ config: () => this.#configure(), texts: () => this.#rebuild() });

    const root = this.attachShadow({ mode: 'open', delegatesFocus: true });

    this.#sheet = menuButtonStyleSheet(this.#link.theme);
    root.adoptedStyleSheets = [this.#sheet];
    this.#button = document.createElement('button');
    this.#button.className = 'button';
    this.#button.type = 'button';
    this.#button.setAttribute('part', 'button');

    const chevron = document.createElement('span');

    chevron.className = 'chevron';
    chevron.innerHTML = CHEVRON_ICON;
    this.#button.append(document.createElement('slot'), chevron);
    this.#container = document.createElement('div');
    root.append(this.#button, this.#container);
    this.#menu = this.#createMenu();

    // A disabled button's click goes nowhere, also one on its content (light DOM).
    this.addEventListener('click', (event) => {
      if (this.disabled) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, { capture: true });
  }

  /** The menu's entries (`MenuEntry`); none by default. A change applies at once, also to an open menu. */
  get items(): readonly MenuEntry[] {
    return this.#items;
  }

  set items(items: readonly MenuEntry[]) {
    this.#items = items;
    this.#menu.update({ items });
  }

  /** Where the menu opens: `bottom-start` (the default; also for a missing or invalid attribute). */
  get placement(): MenuPlacement {
    return enumAttribute(this.getAttribute('placement'), PLACEMENTS, 'bottom-start');
  }

  set placement(value: MenuPlacement) {
    this.setAttribute('placement', checkedValue(value, PLACEMENTS, 'placement'));
  }

  /** The look: `secondary` (the default; also for a missing or invalid attribute). */
  get variant(): ButtonVariant {
    return enumAttribute(this.getAttribute('variant'), BUTTON_VARIANTS, 'secondary');
  }

  set variant(value: ButtonVariant) {
    this.setAttribute('variant', checkedValue(value, BUTTON_VARIANTS, 'variant'));
  }

  /** The size: `medium` (the default; also for a missing or invalid attribute). */
  get size(): ButtonSize {
    return enumAttribute(this.getAttribute('size'), BUTTON_SIZES, 'medium');
  }

  set size(value: ButtonSize) {
    this.setAttribute('size', checkedValue(value, BUTTON_SIZES, 'size'));
  }

  /** No chevron at its end (a "⋯" or icon-only menu, where it would say "more" twice). The attribute `chevronless`. */
  get chevronless(): boolean {
    return this.hasAttribute('chevronless');
  }

  set chevronless(value: boolean) {
    this.toggleAttribute('chevronless', Boolean(value));
  }

  /** A disabled menu button cannot be opened; an open menu closes. */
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

  attributeChangedCallback(name: string): void {
    if (name === 'placement') {
      this.#menu.update({ placement: this.placement });
    }

    this.#button.disabled = this.disabled;

    // The host has no role: an icon-only menu button's name goes to the inner button.
    const label = this.getAttribute('aria-label');

    if (label === null) {
      this.#button.removeAttribute('aria-label');
    } else {
      this.#button.setAttribute('aria-label', label);
    }

    if (this.disabled) {
      this.#menu.close(false);
    }
  }

  // A provider's new theme or adapter: the stylesheet, and the menu made anew (it takes both only when made).
  #configure(): void {
    const root = this.shadowRoot!;
    const old = this.#sheet;

    this.#sheet = menuButtonStyleSheet(this.#link.theme);
    root.adoptedStyleSheets = [this.#sheet, ...root.adoptedStyleSheets.filter((sheet) => sheet !== old)];
    this.#rebuild();
  }

  #rebuild(): void {
    this.#menu.destroy();
    this.#menu = this.#createMenu();
  }

  #createMenu(): PopupMenu {
    return createPopupMenu({
      container: this.#container,
      triggerElement: this.#button,
      items: this.#items,
      placement: this.placement,
      theme: menuThemeOf(this.#link.theme),
      i18n: this.#link.i18n,
    });
  }
}
