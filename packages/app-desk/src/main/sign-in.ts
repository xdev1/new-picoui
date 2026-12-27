import { html, LitElement } from 'lit';

import 'picoui/button';
import 'picoui/email-field';
import 'picoui/form-layout';
import 'picoui/login';
import 'picoui/password-field';
import 'picoui/text-field';

import { APP_SUBTITLE, APP_TITLE } from './app-title.js';
import { messageOf } from './apps.js';
import { backend } from './backend.js';

/**
 * The sign-in, and the way to a new account: an email address and a password. Where the backend has user names
 * (`auth.userNames`), the sign-in takes one in the address's place.
 */
class DeskSignIn extends LitElement {
  static override properties = {
    creating: { state: true },
    submitting: { state: true },
    error: { state: true },
  };

  /** Whether the form makes a new account. */
  declare creating: boolean;
  declare submitting: boolean;
  declare error: string;

  constructor() {
    super();

    this.creating = false;
    this.submitting = false;
    this.error = '';
  }

  override render() {
    const action = this.creating ? 'Create account' : 'Sign in';

    return html`
      <ui-login
        headline=${APP_TITLE}
        subheadline=${APP_SUBTITLE}
        heading=${action}
        submit-label=${action}
        ?submitting=${this.submitting}
        error=${this.error}
      >
        <form @submit=${this.#submit}>
          <ui-form-layout>
            ${
      !this.creating && backend().auth.userNames
        ? html`<ui-text-field name="login" label="Username or email" autocomplete="username" required></ui-text-field>`
        : html`<ui-email-field name="login" label="Email" autocomplete="username" required></ui-email-field>`
    }
            <ui-password-field
              name="password"
              label="Password"
              autocomplete=${this.creating ? 'new-password' : 'current-password'}
              required
            ></ui-password-field>
          </ui-form-layout>
        </form>
        <ui-button slot="footer" type="button" variant="link" @click=${this.#switch}>
          ${this.creating ? 'Sign in with an account' : 'Create an account'}
        </ui-button>
      </ui-login>
    `;
  }

  #switch() {
    this.creating = !this.creating;
    this.error = '';
  }

  async #submit(event: SubmitEvent) {
    event.preventDefault();

    if (this.submitting) {
      return;
    }

    const data = new FormData(event.target as HTMLFormElement);

    const login = String(data.get('login'));
    const password = String(data.get('password'));

    this.error = '';
    this.submitting = true;

    // Signed in, the page's root shows the shell in this element's place.
    try {
      await (this.creating ? backend().auth.signUp(login, password) : backend().auth.signIn(login, password));
    } catch (error) {
      this.error = messageOf(error);
    }

    this.submitting = false;
  }
}

customElements.define('desk-sign-in', DeskSignIn);
