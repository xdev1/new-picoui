import type { AppRootElement, LoginElement } from '../../main/index.js';
import { demoI18nAdapter } from '../i18n.js';

export { LoginDemo };

const svgUrl = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// A made-up provider's logo, in its own colors.
const ACME_ICON = svgUrl(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><circle cx='12' cy='12' r='10' fill='#1971c2'/><path d='M7 16l5-9l5 9' fill='none' stroke='#fff' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/></svg>`,
);

const HTML = /* html */ `
  <p class="ui-note">
    <code>&lt;ui-login&gt;</code>: the login screen's layout and buttons; the form is the app's (here this package's
    fields). Any user name signs in; the password <code>wrong</code> fails. "Acme ID" fails after a moment.
  </p>
  <ui-app-root>
    <div class="login-demo__frame">
      <ui-login
        class="login-demo__login"
        headline="Back Office"
        subheadline="Acme Corporate"
        heading="Sign in"
        submit-label="Sign in"
      >
        <svg slot="logo" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/>
          <rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>
        </svg>
        <form class="ui-stack" novalidate>
          <ui-text-field name="username" label="User name" autocomplete="username" required></ui-text-field>
          <ui-password-field name="password" label="Password" autocomplete="current-password" required></ui-password-field>
          <ui-checkbox name="remember" label="Remember me"></ui-checkbox>
        </form>
        <span slot="footer">Not yet registered? <a href="#login">Create an account</a></span>
        <span slot="hint">Version 1.2.3</span>
      </ui-login>
    </div>
  </app-root>
  <output class="ui-result" data-result>Not signed in</output>
`;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// The demo of the login, as a light DOM custom element without attributes, so a page can show it alone or together
// with the demos of other components. Exported and not registered: the page registers it under a tag name of its
// choice. A made-up sign in.
class LoginDemo extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (this.#rendered) {
      return;
    }

    this.#rendered = true;
    this.classList.add('ui-stack');
    this.innerHTML = HTML;

    const provider = this.querySelector<AppRootElement>('ui-app-root')!;
    const login = this.querySelector<LoginElement>('ui-login')!;
    const form = this.querySelector<HTMLFormElement>('form')!;
    const result = this.querySelector<HTMLOutputElement>('[data-result]')!;

    provider.i18n = demoI18nAdapter;
    login.providers = [{ id: 'acme', label: 'Acme ID', icon: ACME_ICON }, { id: 'sso', label: 'SSO' }];

    login.signInWith = async (id) => {
      await wait(1200);

      if (id === 'acme') {
        throw new Error('Acme ID is not reachable right now.');
      }

      result.textContent = `Signed in with ${id}`;
    };

    form.addEventListener('submit', (event) => {
      event.preventDefault();

      const data = new FormData(form);

      login.error = '';

      if (!form.checkValidity()) {
        form.reportValidity();

        return;
      }

      login.submitting = true;
      void wait(1200).then(() => {
        login.submitting = false;

        if (data.get('password') === 'wrong') {
          login.error = 'Wrong user name or password.';
        } else {
          result.textContent = `Signed in as ${String(data.get('username'))}${
            data.has('remember') ? ' (remembered)' : ''
          }`;
        }
      });
    });
  }
}
