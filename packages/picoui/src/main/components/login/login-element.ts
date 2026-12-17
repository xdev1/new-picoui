import type { LoginProvider } from '../../index.js';
import { ButtonElement } from '../button/button-element.js';
import { component, createHost } from '../shared/component.js';
import { elementOf, isFilled, slotOf } from '../shared/elements.js';
import { createRegistry } from '../shared/registry.js';
import { SCREEN_CSS } from '../shared/screen-styles.js';
import { themedStyles } from '../shared/stylesheet.js';
import { createLocalizer } from '../shared/texts.js';

export { LoginElement };

// The screen's (`SCREEN_CSS`: the card, the brand, the footer, the hint), at least the window's height, and the
// login's own parts: the heading, the alert, the buttons with their spinner, the line "or", the providers.
const loginCss = /* css */ `
  :host {
    display: grid;
    min-height: 100dvh;
    color: var(--param-text-color);
    font-size: var(--param-large-font-size);
    line-height: 1.5;
  }

  :host([hidden]) {
    display: none;
  }
${SCREEN_CSS}
  /* The screen is as high as the element (a grid item, stretched). */
  .screen {
    min-height: auto;
  }

  .heading {
    margin: 0;
    font-size: calc(var(--param-large-font-size) * 1.2);
    font-weight: 700;
    line-height: 1.25;
  }

  .heading:empty,
  .alert:empty,
  .submit[hidden],
  .or[hidden],
  .providers[hidden] {
    display: none;
  }

  /* A failed sign in. */
  .alert {
    margin: 0;
    padding: 0.7em 0.85em;
    border-radius: var(--param-button-border-radius);
    background: color-mix(in srgb, var(--param-danger-color) 12%, transparent);
    color: var(--param-danger-color);
    font-size: var(--param-font-size);
  }

  .submit,
  .provider {
    display: block;
  }

  .submit::part(button),
  .provider::part(button) {
    width: 100%;
    justify-content: center;
    gap: 0.6em;
    min-height: 2.6em;
  }

  /* "or" between the app's content and the providers. */
  .or {
    display: flex;
    align-items: center;
    gap: 1em;
    color: var(--param-muted-text-color);
    font-size: var(--param-small-font-size);
  }

  .or::before,
  .or::after {
    flex: 1;
    border-top: 1px solid var(--param-divider-color);
    content: '';
  }

  .providers {
    display: flex;
    flex-direction: column;
    gap: 0.5em;
  }

  /* A provider's icon, in its own colors. */
  .provider-icon {
    flex: none;
    font-size: var(--param-large-font-size);
    width: 1.125em;
    height: 1.125em;
    background: center / contain no-repeat;
  }

  /* What runs: in the submit button before its label, in a provider's in place of its icon. */
  .spinner {
    flex: none;
    box-sizing: border-box;
    font-size: var(--param-large-font-size);
    width: 1em;
    height: 1em;
    border: 2px solid currentColor;
    border-right-color: transparent;
    border-radius: 50%;
    animation: login-spin 0.7s linear infinite;
  }

  @keyframes login-spin {
    to {
      rotate: 1turn;
    }
  }

  /* Narrow or touch: bigger targets. */
  @media (max-width: 30em), (pointer: coarse) {
    .submit::part(button),
    .provider::part(button) {
      min-height: 3.15em;
    }
  }
`;

const loginStyles = themedStyles(loginCss);

const buttonTag = createRegistry('login-button', () => class extends ButtonElement {});

function spinner(): HTMLElement {
  const element = elementOf('span', 'spinner');

  element.setAttribute('aria-hidden', 'true');

  return element;
}

/**
 * The login screen: its layout (a card a bit above the middle of the window, edge to edge on a phone) and its buttons
 * (the submit button, the identity providers'). The app gives the form and owns it: its fields, its `submit` handler,
 * its checks.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-login headline="Back Office" heading="Sign in" submit-label="Sign in">
 *   <form><app-text-field name="username" label="Username" autocomplete="username"></app-text-field>…</form>
 * </app-login>
 * ```
 */
class LoginElement extends component({
  description:
    'The login screen: a card with the brand, the app\'s form, the submit button and the identity providers\' buttons. The app owns the form and its checks.',
  props: {
    headline: {
      type: String,
      default: '',
      attr: { reflected: true },
      description:
        'The brand: the app\'s name on top of the card, with `subheadline` and the slot `logo`; `\'\'`: none.',
    },
    subheadline: {
      type: String,
      default: '',
      attr: { reflected: true },
      description: 'The line below the app\'s name (only with `headline`).',
    },
    heading: {
      type: String,
      default: '',
      attr: { reflected: true },
      description: 'The view\'s heading, e.g. "Sign in"; `\'\'`: none.',
    },
    submitLabel: {
      type: String,
      default: '',
      attr: { reflected: true },
      description:
        'The submit button below the app\'s content (e.g. "Sign in"; `\'\'`: none). It submits the app\'s form (the first `<form>` in the default slot); so does Enter in its inputs.',
    },
    submitting: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'While the app\'s handler runs: the submit button\'s spinner, the providers disabled.',
    },
    error: {
      type: String,
      default: '',
      attr: { reflected: true },
      description: 'Why the sign in failed, above the submit button; `\'\'`: nothing.',
    },
    providers: {
      type: Array,
      default: [] as readonly LoginProvider[],
      description:
        'The identity providers: a button each below the app\'s content (after a line "or"), with `signInWith`.',
    },
    signInWith: {
      type: Function,
      default: null as ((providerId: string) => void | Promise<void>) | null,
      description:
        'The app signs in with a provider (a redirect, a popup); `null`: no provider buttons. A promise shows the button\'s spinner while pending; one rejected with a message shows it (else the login\'s own text).',
    },
  },
  styles: loginStyles,
  slots: {
    '': 'The view: the app\'s form (the submit button submits it), notes.',
    'logo': 'With the brand (only with `headline`), in place of the default logo.',
    'footer': 'Below a line, centered (e.g. "Not yet registered? Create an account").',
    'hint': 'A small note below the card.',
  },
  parts: {
    submit: 'The submit button.',
  },
}) {
  readonly #host = createHost(this);

  readonly #brand = elementOf('div', 'brand');

  readonly #logo = elementOf('span', 'logo');

  readonly #logoSlot = slotOf('logo');

  readonly #title = elementOf('p', 'title');

  readonly #subtitle = elementOf('p', 'subtitle');

  readonly #heading = elementOf('p', 'heading');

  readonly #content = slotOf();

  readonly #alert = elementOf('p', 'alert');

  readonly #submit: ButtonElement;

  readonly #or = elementOf('div', 'or');

  readonly #providersBox = elementOf('div', 'providers');

  readonly #footer = elementOf('div', 'footer');

  readonly #footerSlot = slotOf('footer');

  // The provider whose sign in runs.
  #running: string | undefined;

  // A failed sign in with a provider: its message (`undefined`: the login's own text).
  #failure: { message: string | undefined } | undefined;

  constructor() {
    super();

    // The host made the shadow root for the stylesheet.
    const root = this.shadowRoot!;

    this.#submit = document.createElement(buttonTag()) as ButtonElement;
    this.#submit.className = 'submit';
    this.#submit.type = 'button';
    this.#submit.variant = 'primary';
    this.#submit.setAttribute('part', 'submit');
    this.#submit.addEventListener('click', () => this.#submitForm());
    this.#title.setAttribute('role', 'heading');
    this.#title.setAttribute('aria-level', '1');
    this.#heading.setAttribute('role', 'heading');
    this.#heading.setAttribute('aria-level', '2');
    this.#alert.setAttribute('role', 'alert');
    this.#logo.setAttribute('aria-hidden', 'true');
    this.#logoSlot.append(elementOf('span', 'default-logo'));
    this.#logo.append(this.#logoSlot);
    this.#brand.append(this.#logo, elementOf('div', '', this.#title, this.#subtitle));
    this.#footer.append(this.#footerSlot);
    root.append(
      elementOf(
        'div',
        'screen',
        elementOf(
          'div',
          'column',
          elementOf(
            'main',
            'card',
            this.#brand,
            this.#heading,
            this.#content,
            this.#alert,
            this.#submit,
            this.#or,
            this.#providersBox,
            this.#footer,
          ),
          slotOf('hint'),
        ),
      ),
    );

    for (const slot of [this.#content, this.#footerSlot]) {
      slot.addEventListener('slotchange', () => this.#host.requestUpdate());
    }

    this.addEventListener('keydown', (event) => this.#enter(event));

    this.#host.addController({ hostUpdate: () => this.#render() });
  }

  // The app's form: the first `<form>` in the default slot (slotted itself, or inside a slotted element).
  #form(): HTMLFormElement | undefined {
    for (const element of this.#content.assignedElements()) {
      const form = element instanceof HTMLFormElement ? element : element.querySelector('form');

      if (form !== null) {
        return form;
      }
    }

    return undefined;
  }

  // The submit button is the element's: it submits the app's form (its submit event, the app's checks and handler).
  #submitForm(): void {
    if (!this.submitting && this.#running === undefined) {
      this.#form()?.requestSubmit();
    }
  }

  // Enter in a plain input of the app's form submits it, like a submit button of its own: natively, a form with two
  // inputs and none does nothing (this package's fields submit by themselves). After the input's own handlers; not
  // while an IME composes, not for a form with a submit button of its own (the browser submits it).
  #enter(event: KeyboardEvent): void {
    const form = this.#form();
    const input = event.target;

    if (
      event.key !== 'Enter' || event.isComposing || event.defaultPrevented || this.submitLabel === ''
      || !(input instanceof HTMLInputElement) || form === undefined || input.form !== form
      || form.querySelector('button[type="submit"], button:not([type]), input[type="submit"]') !== null
    ) {
      return;
    }

    event.preventDefault();
    this.#submitForm();
  }

  async #choose(id: string): Promise<void> {
    const signInWith = this.signInWith;

    if (signInWith === null || this.#running !== undefined || this.submitting) {
      return;
    }

    this.#running = id;
    this.#failure = undefined;
    this.#host.requestUpdate();

    try {
      await signInWith(id);
    } catch (reason) {
      this.#failure = { message: reason instanceof Error && reason.message !== '' ? reason.message : undefined };
    } finally {
      this.#running = undefined;
      this.#host.requestUpdate();
    }
  }

  #render(): void {
    const text = createLocalizer(this.#host.i18n);
    const providers = this.signInWith === null ? [] : this.providers;
    const submitting = this.submitting;

    this.#brand.hidden = this.headline === '';
    this.#title.textContent = this.headline;
    this.#subtitle.textContent = this.subheadline;
    this.#heading.textContent = this.heading;
    this.#alert.textContent = this.error;
    this.#submit.hidden = this.submitLabel === '';
    // Its spinner while the app's handler runs; disabled while a provider's sign in runs.
    this.#submit.disabled = this.#running !== undefined;
    this.#submit.setAttribute('aria-busy', String(submitting));
    this.#submit.replaceChildren(...(submitting ? [spinner()] : []), this.submitLabel);
    this.#or.hidden = providers.length === 0 || !isFilled(this.#content);
    this.#or.textContent = text('loginOr', null);
    this.#providersBox.hidden = providers.length === 0;
    this.#providersBox.replaceChildren(
      ...providers.map((provider) =>
        this.#providerButton(provider, text('loginContinueWith', { provider: provider.label }))
      ),
      ...(this.#failure === undefined
        ? []
        : [this.#failureAlert(this.#failure.message ?? text('loginProviderFailed', null))]),
    );
    this.#footer.hidden = !isFilled(this.#footerSlot);
  }

  // The clicked button shows the spinner, the others are disabled while it runs.
  #providerButton(provider: LoginProvider, label: string): ButtonElement {
    const button = document.createElement(buttonTag()) as ButtonElement;
    const running = this.#running === provider.id;

    button.className = 'provider';
    button.type = 'button';
    button.dataset['provider'] = provider.id;
    button.disabled = (this.#running !== undefined && !running) || this.submitting;
    button.setAttribute('aria-busy', String(running));
    button.addEventListener('click', () => void this.#choose(provider.id));

    if (running) {
      button.append(spinner());
    } else if (provider.icon !== undefined) {
      const icon = elementOf('span', 'provider-icon');

      icon.setAttribute('aria-hidden', 'true');
      icon.style.backgroundImage = provider.icon;
      button.append(icon);
    }

    button.append(label);

    return button;
  }

  #failureAlert(message: string): HTMLElement {
    const alert = elementOf('p', 'alert');

    alert.setAttribute('role', 'alert');
    alert.textContent = message;

    return alert;
  }
}
