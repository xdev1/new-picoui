import type { ButtonSize, ButtonType, ButtonVariant } from '../../index.js';
import { checkedValue, enumAttribute } from '../shared/attributes.js';
import { buttonStyleSheet } from '../shared/button-styles.js';
import { UiConfigLink } from '../shared/ui-config.js';
import { askUiConfig } from '../shared/ui-context.js';
import { constant } from '../shared/utils.js';

export { BUTTON_SIZES, BUTTON_VARIANTS, ButtonElement };

const BUTTON_TYPES = constant(['submit', 'reset', 'button'] as const satisfies readonly ButtonType[]);

const BUTTON_VARIANTS = constant(
  ['secondary', 'primary', 'danger', 'subtle', 'link'] as const satisfies readonly ButtonVariant[],
);

const BUTTON_SIZES = constant(['small', 'medium', 'large'] as const satisfies readonly ButtonSize[]);

// The host's ARIA attributes that describe the button: handed on to the inner button, which assistive tech reads (the
// host has no role). So an icon-only button gets its name (`aria-label`), a toggle its state (`aria-pressed`).
const FORWARDED_ARIA = constant([
  'aria-label',
  'aria-description',
  'aria-pressed',
  'aria-expanded',
  'aria-current',
  'aria-keyshortcuts',
  'aria-disabled',
]);

/**
 * A button in the theme's look (the design language's by default): its content is the element's (text, icons), its look
 * `variant` and `size`. Form-associated: `type` `submit` (the default) submits its form, `reset` resets it; a
 * disabled fieldset disables it. A disabled button fires no `click`. A canceled click (`preventDefault()`) neither
 * submits nor resets; the form's submit or reset follows the click in a task of its own.
 *
 * The app registers it under a tag of its choice; its theme comes from the nearest `AppRootElement` (none:
 * the default theme):
 * ```ts
 * customElements.define('app-button', ButtonElement);
 * ```
 *
 * A form's `submit` event has no `submitter` for it: the browser takes only its own buttons as submitters.
 *
 * The host's `aria-label`, `aria-description`, `aria-pressed`, `aria-expanded`, `aria-current` and
 * `aria-keyshortcuts` are the inner button's too (an icon-only button's name, a toggle's state).
 */
class ButtonElement extends HTMLElement {
  static readonly formAssociated = true;

  static readonly observedAttributes = ['disabled', ...FORWARDED_ARIA];

  readonly #internals: ElementInternals;

  readonly #button: HTMLButtonElement;

  // The button has no texts: only the theme counts.
  readonly #link: UiConfigLink;

  #formDisabled = false;

  constructor() {
    super();

    this.#link = new UiConfigLink({ config: () => this.#configure(), texts: () => {} });
    this.#internals = this.attachInternals();

    const root = this.attachShadow({ mode: 'open', delegatesFocus: true });

    root.adoptedStyleSheets = [buttonStyleSheet(this.#link.theme)];
    this.#button = document.createElement('button');
    this.#button.className = 'button';
    this.#button.setAttribute('part', 'button');
    this.#button.type = 'button';
    this.#button.append(document.createElement('slot'));
    root.append(this.#button);

    // Before every listener of the app (capture on the target comes first): a disabled button's click goes nowhere.
    // The click may come from its content (light DOM), which the inner button's `disabled` does not stop.
    this.addEventListener('click', (event) => {
      if (this.#isDisabled()) {
        event.preventDefault();
        event.stopImmediatePropagation();

        return;
      }

      // Like a `<button>`'s activation: after the whole dispatch, so a listener anywhere on the way (also React's, on
      // its root) can cancel it. A task, not a microtask: microtasks run between the listeners.
      setTimeout(() => {
        if (!event.defaultPrevented) {
          this.#activate();
        }
      });
    }, { capture: true });
  }

  /** What the button does in its form: `submit` (the default; also for a missing or invalid attribute). */
  get type(): ButtonType {
    return enumAttribute(this.getAttribute('type'), BUTTON_TYPES, 'submit');
  }

  set type(value: ButtonType) {
    this.setAttribute('type', checkedValue(value, BUTTON_TYPES, 'type'));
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

  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }

  set disabled(value: boolean) {
    this.toggleAttribute('disabled', Boolean(value));
  }

  get form(): HTMLFormElement | null {
    return this.#internals.form;
  }

  get labels(): NodeList {
    return this.#internals.labels;
  }

  connectedCallback(): void {
    this.#link.connect(this);
  }

  disconnectedCallback(): void {
    this.#link.disconnect();
  }

  /** Internal: asks the provider again. */
  [askUiConfig](): void {
    this.#link.ask();
  }

  attributeChangedCallback(): void {
    this.#render();
  }

  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    this.#render();
  }

  // A provider's new theme.
  #configure(): void {
    this.shadowRoot!.adoptedStyleSheets = [buttonStyleSheet(this.#link.theme)];
  }

  #activate(): void {
    const form = this.#internals.form;

    if (this.type === 'submit') {
      form?.requestSubmit();
    } else if (this.type === 'reset') {
      form?.reset();
    }
  }

  #isDisabled(): boolean {
    return this.disabled || this.#formDisabled;
  }

  #render(): void {
    this.#button.disabled = this.#isDisabled();

    for (const name of FORWARDED_ARIA) {
      const value = this.getAttribute(name);

      if (value === null) {
        this.#button.removeAttribute(name);
      } else {
        this.#button.setAttribute(name, value);
      }
    }
  }
}
