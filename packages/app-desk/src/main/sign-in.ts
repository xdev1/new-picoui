import { html, LitElement } from 'lit';

import 'picoui/button';
import 'picoui/email-field';
import 'picoui/form-layout';
import 'picoui/login';
import 'picoui/password-field';

import { APP_SUBTITLE, APP_TITLE } from './app-title.js';
import { supabase } from './supabase.js';

/** The sign-in, and the way to a new account: an email address and a password of Supabase Auth. */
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
            <ui-email-field name="email" label="Email" autocomplete="username" required></ui-email-field>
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

    if (this.submitting || !supabase) {
      return;
    }

    const data = new FormData(event.target as HTMLFormElement);

    const credentials = {
      email: String(data.get('email')),
      password: String(data.get('password')),
    };

    this.error = '';
    this.submitting = true;

    // Signed in, the page's root shows the shell in this element's place.
    const { error } = this.creating
      ? await supabase.auth.signUp(credentials)
      : await supabase.auth.signInWithPassword(credentials);

    this.submitting = false;
    this.error = error?.message ?? '';
  }
}

customElements.define('desk-sign-in', DeskSignIn);
