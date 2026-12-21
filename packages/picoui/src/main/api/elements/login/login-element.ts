import type { IconContent } from '../../common/icon.js';

export type { LoginElement, LoginProvider };

/**
 * The login screen: a card with the brand, the app's form, the submit button and the identity
 * providers' buttons. The app owns the form and its checks.
 *
 * @tagname ui-login
 * @slot - The view: the app's form (the submit button submits it), notes.
 * @slot logo - With the brand (only with `headline`), in place of the default logo.
 * @slot footer - Below a line, centered (e.g. "Not yet registered? Create an account").
 * @slot hint - A small note below the card.
 * @csspart submit - The submit button.
 */
declare class LoginElement extends HTMLElement {
  /**
   * The brand: the app's name on top of the card, with `subheadline` and the slot `logo`; `''`:
   * none.
   *
   * @default ''
   * @attr headline
   * @reflect
   */
  headline: string;

  /**
   * The line below the app's name (only with `headline`).
   *
   * @default ''
   * @attr subheadline
   * @reflect
   */
  subheadline: string;

  /**
   * The view's heading, e.g. "Sign in"; `''`: none.
   *
   * @default ''
   * @attr heading
   * @reflect
   */
  heading: string;

  /**
   * The submit button below the app's content (e.g. "Sign in"; `''`: none). It submits the app's
   * form (the first `<form>` in the default slot); so does Enter in its inputs.
   *
   * @default ''
   * @attr submit-label
   * @reflect
   */
  submitLabel: string;

  /**
   * While the app's handler runs: the submit button's spinner, the providers disabled.
   *
   * @default false
   * @attr submitting
   * @reflect
   */
  submitting: boolean;

  /**
   * Why the sign in failed, above the submit button; `''`: nothing.
   *
   * @default ''
   * @attr error
   * @reflect
   */
  error: string;

  /**
   * The identity providers: a button each below the app's content (after a line "or"), with
   * `signInWith`.
   *
   * @default []
   */
  providers: readonly LoginProvider[];

  /**
   * The app signs in with a provider (a redirect, a popup); `null`: no provider buttons. A promise
   * shows the button's spinner while pending; one rejected with a message shows it (else the
   * login's own text).
   *
   * @default null
   */
  signInWith: ((providerId: string) => void | Promise<void>) | null;
}

/** An identity provider (OIDC, SSO) of the login: a button "Continue with <label>". */
type LoginProvider = {
  id: string;
  label: string;
  /** Before the label; a CSS image (`url(…)` of an SVG or a picture) here in its own colors. */
  icon?: IconContent;
};
