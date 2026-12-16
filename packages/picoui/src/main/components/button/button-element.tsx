/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type { ButtonSize, ButtonType, ButtonVariant } from '../../index.js';
import { buttonStyles } from '../shared/button-styles.js';
import { createHost, faceComponent } from '../shared/component.js';
import { constant } from '../shared/utils.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';

export { BUTTON_SIZES, BUTTON_VARIANTS, ButtonElement };

const BUTTON_TYPES = constant(['submit', 'reset', 'button'] as const satisfies readonly ButtonType[]);

const BUTTON_VARIANTS = constant(
  ['secondary', 'primary', 'danger', 'subtle', 'link'] as const satisfies readonly ButtonVariant[],
);

const BUTTON_SIZES = constant(['small', 'medium', 'large'] as const satisfies readonly ButtonSize[]);

// The host's ARIA attributes that describe the button: handed on to the inner button, which assistive tech reads (the
// host has no role). So an icon-only button gets its name (`aria-label`), a toggle its state (`aria-pressed`).
const forwardedAria = constant([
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
class ButtonElement extends faceComponent({
  description: 'A button in the theme\'s look. In a form it submits or resets it.',
  props: {
    type: {
      type: String,
      default: 'submit' as ButtonType,
      check: (value) => BUTTON_TYPES.includes(value),
      attr: { reflected: true },
      description: 'What the button does in its form: it submits it, resets it, or does nothing there.',
    },
    variant: {
      type: String,
      default: 'secondary' as ButtonVariant,
      check: (value) => BUTTON_VARIANTS.includes(value),
      attr: { reflected: true },
      description: 'The look.',
    },
    size: {
      type: String,
      default: 'medium' as ButtonSize,
      check: (value) => BUTTON_SIZES.includes(value),
      attr: { reflected: true },
      description: 'The size: the text size, which the padding follows.',
    },
    disabled: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'Whether it is off: no focus, no click.',
    },
  },
  styles: buttonStyles,
  observedAttributes: forwardedAria,
  slots: {
    '': 'The button\'s content: text, icons.',
  },
  parts: {
    button: 'The native button inside.',
  },
}) {
  readonly #host = createHost(this, () => this.#render());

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

  #activate(): void {
    const form = this.#host.internals.form;

    if (this.type === 'submit') {
      form?.requestSubmit();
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
      <button class="button" part="button" type="button" disabled={this.#isDisabled()} {...aria}>
        <slot />
      </button>
    );
  }
}
