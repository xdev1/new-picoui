import type { MenuEntry, MenuPlacement } from '../../api/common/menu.js';
import type * as api from '../../api/elements/menu-button/menu-button-element.js';
import type { ButtonSize, ButtonVariant } from '../../index.js';
import { buttonSizes, buttonVariants } from '../button/button-element.js';
import { menuButtonStyles } from '../shared/button-styles.js';
import { component, createHost } from '../shared/component.js';
import { createPopupMenu } from '../shared/menu/create-popup-menu.js';
import type { PopupMenu } from '../shared/menu/types.js';

export { MenuButtonElement };

const placements = [
  'bottom-start',
  'bottom-end',
  'top-start',
  'top-end',
  'right-start',
  'right-end',
] as const satisfies readonly MenuPlacement[];

const chevronIcon =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6l6 -6"/></svg>';

/**
 * A menu button: the button's look (`variant`, `danger`, `size`, `disabled`; its content the element's) with a chevron at its
 * end; a click, Enter, Space or ↓ opens its menu (the popup menu (`../shared/menu/`)), ↑ at its last item. The menu's entries are
 * `items` (`MenuEntry`: actions with their `onSelect`, checkbox and radio items, sections, submenus), placed
 * by `placement`. Not form-associated: it submits nothing.
 *
 * The app registers it under a tag of its choice; its adapter and theme come from the nearest
 * `AppRootElement` (none: English, the default theme):
 * ```ts
 * customElements.define('app-menu-button', MenuButtonElement);
 * ```
 */
class MenuButtonElement extends component({
  props: {
    items: {
      type: Array,
      default: [] as readonly MenuEntry[],
    },
    placement: {
      type: String,
      default: 'bottom-start' as MenuPlacement,
      check: (value) => placements.includes(value),
      attr: { reflected: true },
    },
    variant: {
      type: String,
      default: 'secondary' as ButtonVariant,
      check: (value) => buttonVariants.includes(value),
      attr: { reflected: true },
    },
    danger: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    size: {
      type: String,
      default: 'medium' as ButtonSize,
      check: (value) => buttonSizes.includes(value),
      attr: { reflected: true },
    },
    chevronless: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    disabled: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
  },
  styles: menuButtonStyles,
  delegatesFocus: true,
  observedAttributes: ['aria-label'],
}) implements api.MenuButtonElement {
  readonly #host = createHost(this);

  readonly #button: HTMLButtonElement;

  readonly #container: HTMLDivElement;

  #menu: PopupMenu;

  // The provider's theme, adapter and language the menu was made with (it takes them only when made), and the
  // settings it was given last.
  #menuConfig: readonly unknown[];

  #menuItems: readonly MenuEntry[];

  #menuPlacement: MenuPlacement;

  constructor() {
    super();

    this.#button = document.createElement('button');
    this.#button.className = 'button';
    this.#button.type = 'button';
    this.#button.setAttribute('part', 'button');

    const chevron = document.createElement('span');

    chevron.className = 'chevron';
    chevron.setAttribute('part', 'chevron');
    chevron.innerHTML = chevronIcon;
    const slot = document.createElement('slot');

    // Whether it has a text: read with each render.
    slot.addEventListener('slotchange', () => this.#host.requestUpdate());
    this.#button.append(slot, chevron);
    this.#container = document.createElement('div');
    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(this.#button, this.#container);
    this.#menuConfig = this.#configOfMenu();
    this.#menuItems = this.items;
    this.#menuPlacement = this.placement;
    this.#menu = this.#createMenu();

    // A disabled button's click goes nowhere, also one on its content (light DOM).
    this.addEventListener('click', (event) => {
      if (this.disabled) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, { capture: true });

    this.#host.addController({
      hostDisconnected: () => this.#menu.close(false),
      hostUpdate: () => this.#render(),
    });
  }

  #configOfMenu(): readonly unknown[] {
    return [this.#host.theme, this.#host.i18n, this.#host.i18n?.currentLocale()];
  }

  #render(): void {
    const config = this.#configOfMenu();

    if (config.some((each, index) => each !== this.#menuConfig[index])) {
      this.#menuConfig = config;
      this.#menuItems = this.items;
      this.#menuPlacement = this.placement;
      this.#menu.destroy();
      this.#menu = this.#createMenu();
    } else if (this.items !== this.#menuItems || this.placement !== this.#menuPlacement) {
      this.#menuItems = this.items;
      this.#menuPlacement = this.placement;
      this.#menu.update({ items: this.items, placement: this.placement });
    }

    this.#button.disabled = this.disabled;
    // Only an icon, no text and no chevron: on a touch screen it keeps its size (the stylesheet's rule).
    this.#button.toggleAttribute('data-icon-only', this.chevronless && this.textContent?.trim() === '');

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

  #createMenu(): PopupMenu {
    return createPopupMenu({
      container: this.#container,
      triggerElement: this.#button,
      items: this.items,
      placement: this.placement,
      theme: this.#host.theme,
      i18n: this.#host.i18n,
    });
  }
}
