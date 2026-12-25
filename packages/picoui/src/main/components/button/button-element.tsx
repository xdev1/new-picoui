/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/button/button-element.js';
import type { ButtonSize, ButtonType, ButtonVariant } from '../../index.js';
import { buttonStyles } from '../shared/button-styles.js';
import { createHost, faceComponent } from '../shared/component.js';
import { isSubmitButton } from '../shared/implicit-submit.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';

export { ButtonElement, buttonSizes, buttonVariants };

const buttonTypes = ['submit', 'reset', 'button'] as const satisfies readonly ButtonType[];

const buttonVariants = ['secondary', 'primary', 'subtle', 'link'] as const satisfies readonly ButtonVariant[];

const buttonSizes = ['small', 'medium', 'large'] as const satisfies readonly ButtonSize[];

// The host's ARIA attributes that describe the button: handed on to the inner button, which assistive tech reads (the
// host has no role). So an icon-only button gets its name (`aria-label`), a toggle its state (`aria-pressed`).
const forwardedAria = [
  'aria-label',
  'aria-description',
  'aria-pressed',
  'aria-expanded',
  'aria-haspopup',
  'aria-current',
  'aria-keyshortcuts',
  'aria-disabled',
] as const;

/**
 * A button in the theme's look (the design language's by default): its content is the element's (text, icons), its look
 * `variant`, `danger` and `size`. Form-associated: `type` `submit` (the default) submits its form, `reset` resets it; a
 * disabled fieldset disables it. A disabled button fires no `click`. A canceled click (`preventDefault()`) neither
 * submits nor resets; the form's submit or reset follows the click in a task of its own.
 *
 * The app registers it under a tag of its choice; its theme comes from the nearest `AppRootElement` (none:
 * the default theme):
 * ```ts
 * customElements.define('app-button', ButtonElement);
 * ```
 *
 * A form's `submit` event has no `submitter` for it: the browser takes only its own buttons as submitters. Its
 * `name` and `value` are the form's while the form is submitted by it, like a `<button>`'s.
 *
 * The host's `aria-label`, `aria-description`, `aria-pressed`, `aria-expanded`, `aria-current` and
 * `aria-keyshortcuts` are the inner button's too (an icon-only button's name, a toggle's state).
 */
class ButtonElement extends faceComponent({
  props: {
    type: {
      type: String,
      default: 'submit' as ButtonType,
      check: (value) => buttonTypes.includes(value),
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
    disabled: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    name: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    value: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
  },
  styles: buttonStyles,
  observedAttributes: forwardedAria,
}) implements api.ButtonElement {
  // Its `name` and `value` are in the form only while the form is submitted by it.
  readonly #host = createHost(this, () => this.#render(), undefined, () => (this.#submitting ? this.value : null));

  #submitting = false;

  constructor() {
    super();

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

  // The form's default button when it is the first that submits (Enter in a field clicks it).
  get [isSubmitButton](): boolean {
    return this.type === 'submit';
  }

  #activate(): void {
    const form = this.#host.internals.form;

    if (this.type === 'submit' && form !== null) {
      // The `submit` event and the form's data (its listeners', the browser's own submission) come within
      // `requestSubmit()`: only then is its value the form's.
      this.#submitting = true;
      this.#host.requestUpdate();

      try {
        form.requestSubmit();
      } finally {
        this.#submitting = false;
        this.#host.requestUpdate();
      }
    } else if (this.type === 'reset') {
      form?.reset();
    }
  }

  #isDisabled(): boolean {
    return this.disabled || this.#host.formDisabled;
  }

  #render(): VElement {
    const aria = Object.fromEntries(forwardedAria.map((name) => [name, this.getAttribute(name)]));

    return (
      <button
        class="button"
        part="button"
        type="button"
        disabled={this.#isDisabled()}
        // Only an icon, no text: on a touch screen it keeps its size (the stylesheet's rule).
        data-icon-only={this.textContent?.trim() === '' ? '' : undefined}
        {...aria}
      >
        <slot onslotchange={() => this.#host.requestUpdate()} />
      </button>
    );
  }
}
