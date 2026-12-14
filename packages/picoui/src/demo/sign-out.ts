import type { LoginElement } from '../main/index.js';

export { signOut };

type SignOutOptions = {
  /** The login's brand: the app's. */
  headline: string;
  subheadline: string;
  /** A class of the login, e.g. for its height in a frame. */
  loginClass?: string;
  /** Called after the made-up sign in, the app shown again. */
  onSignIn?: () => void;
};

const SIGN_IN_MS = 600;

const FORM = /* html */ `
  <form class="ui-stack" novalidate>
    <ui-text-field name="username" label="User name"></ui-text-field>
    <ui-password-field name="password" label="Password"></ui-password-field>
  </form>
  <span slot="hint">A made-up login: any input signs in.</span>
`;

// A made-up sign out, for the "Sign out" of a demo's user menu: this package's login in the app's place (the app
// hidden, so it keeps its state), until a made-up sign in shows the app again.
function signOut(app: HTMLElement, { headline, subheadline, loginClass, onSignIn }: SignOutOptions): void {
  const login = document.createElement('ui-login') as LoginElement;

  login.headline = headline;
  login.subheadline = subheadline;
  login.heading = 'Sign in';
  login.submitLabel = 'Sign in';
  login.innerHTML = FORM;

  if (loginClass !== undefined) {
    login.classList.add(loginClass);
  }

  login.querySelector('form')!.addEventListener('submit', (event) => {
    event.preventDefault();
    login.submitting = true;

    setTimeout(() => {
      login.remove();
      app.hidden = false;
      onSignIn?.();
    }, SIGN_IN_MS);
  });

  app.hidden = true;
  app.after(login);
}
