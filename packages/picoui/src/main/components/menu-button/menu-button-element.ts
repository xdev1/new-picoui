import type { MenuEntry, MenuPlacement } from '../../api/menu.js';
import type { ButtonSize, ButtonVariant } from '../../index.js';
import { BUTTON_SIZES, BUTTON_VARIANTS } from '../button/button-element.js';
import { menuButtonStyles } from '../shared/button-styles.js';
import { component, createHost } from '../shared/component.js';
import { createPopupMenu } from '../shared/menu/create-popup-menu.js';
import type { PopupMenu } from '../shared/menu/types.js';
import { menuThemeOf } from '../shared/menu-theme.js';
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
 * The app registers it under a tag of its choice; its adapter and theme come from the nearest
 * `AppRootElement` (none: English, the default theme):
 * ```ts
 * customElements.define('app-menu-button', MenuButtonElement);
 * ```
 */
class MenuButtonElement extends component({
  description:
    'A button with a menu: the button\'s look with a chevron at its end; a click, Enter, Space or ↓ opens its menu, ↑ at its last item.',
  props: {
    items: {
      type: Array,
      default: [] as readonly MenuEntry[],
      description:
        'The menu\'s entries: actions with their `onSelect`, checkbox and radio items, sections, submenus. A change applies at once, also to an open menu.',
    },
    placement: {
      type: String,
      default: 'bottom-start' as MenuPlacement,
      check: (value) => PLACEMENTS.includes(value),
      attr: { reflected: true },
      description: 'Where the menu opens; it flips where there is no room.',
    },
    variant: {
      type: String,
      default: 'secondary' as ButtonVariant,
      check: (value) => BUTTON_VARIANTS.includes(value),
      attr: { reflected: true },
      description: 'The look, the button\'s.',
    },
    size: {
      type: String,
      default: 'medium' as ButtonSize,
      check: (value) => BUTTON_SIZES.includes(value),
      attr: { reflected: true },
      description: 'The size: the text size, which the padding follows.',
    },
    chevronless: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'No chevron at its end (a ⋯ or icon-only menu button, named by the host\'s `aria-label`).',
    },
    disabled: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'Whether it is off: no click, and an open menu closes.',
    },
  },
  styles: menuButtonStyles,
  delegatesFocus: true,
  observedAttributes: ['aria-label'],
  slots: {
    '': 'The button\'s content: text, icons.',
  },
  parts: {
    button: 'The native button inside.',
    chevron: 'The chevron at its end (a host hides it, e.g. for an icon-only button in a narrow layout).',
    menu: 'Every popup of its menu.',
    submenu: 'A submenu\'s or an item menu\'s popup (also a `menu`).',
  },
}) {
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
    chevron.innerHTML = CHEVRON_ICON;
    this.#button.append(document.createElement('slot'), chevron);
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
      theme: menuThemeOf(this.#host.theme),
      i18n: this.#host.i18n,
    });
  }
}
