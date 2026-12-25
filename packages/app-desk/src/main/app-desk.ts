import type { Session } from '@supabase/supabase-js';
import { css, html, LitElement, nothing } from 'lit';

import 'picoui/status-view';

import './shell.js';
import './sign-in.js';
import { supabase } from './supabase.js';

/** The page's root: the sign-in, then the shell of the signed-in user. */
class AppDesk extends LitElement {
  static override properties = {
    session: { state: true },
    ready: { state: true },
  };

  static override styles = css`
    :host {
      display: block;
      height: 100dvh;
    }
  `;

  /** The signed-in user's session of Supabase Auth. */
  declare session: Session | null;
  /** Whether Supabase has said who is signed in. */
  declare ready: boolean;

  #endAuthListener = () => {};

  constructor() {
    super();

    this.session = null;
    this.ready = false;
  }

  override connectedCallback() {
    super.connectedCallback();

    // Called at once with the session the browser kept, then with each sign-in and sign-out.
    const listener = supabase?.auth.onAuthStateChange((_event, session) => {
      this.session = session;
      this.ready = true;
    });

    this.#endAuthListener = () => listener?.data.subscription.unsubscribe();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#endAuthListener();
  }

  override render() {
    if (!supabase) {
      return html`
        <ui-status-view
          layout="screen"
          kind="error"
          heading="No Supabase instance"
          message="Copy .env.example to .env.local, fill in the key and start again."
        ></ui-status-view>
      `;
    }

    if (!this.ready) {
      return nothing;
    }

    if (!this.session) {
      return html`<desk-sign-in></desk-sign-in>`;
    }

    return html`<desk-shell exportparts="content" .session=${this.session}></desk-shell>`;
  }
}

customElements.define('app-desk', AppDesk);
