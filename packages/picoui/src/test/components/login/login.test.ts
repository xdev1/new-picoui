import { describe, expect, it, vi } from 'vitest';

import type { AppRootElement as AppRootType } from '../../../main/index.js';
import { AppRootElement, LoginElement } from '../../../main/index.js';

customElements.define('test-login', class extends LoginElement {});
customElements.define('test-login-provider', class extends AppRootElement {});

const form = '<form><input name="username"><input name="password" type="password"></form>';

function mount(attributes: Readonly<Record<string, string>> = {}, html = form): LoginElement {
  const login = document.createElement('test-login') as LoginElement;

  for (const [name, value] of Object.entries(attributes)) {
    login.setAttribute(name, value);
  }

  login.innerHTML = html;
  document.body.append(login);

  return login;
}

const part = <E extends HTMLElement = HTMLElement>(login: LoginElement, selector: string) =>
  login.shadowRoot!.querySelector<E>(selector)!;

const parts = (login: LoginElement, selector: string) => [...login.shadowRoot!.querySelectorAll<HTMLElement>(selector)];

const press = (button: HTMLElement) => button.shadowRoot!.querySelector('button')!.click();

// Lets a `slotchange`, a click's task and a promise's callbacks arrive.
const settle = () => new Promise((resolve) => setTimeout(resolve, 10));

// The app's submit handler, which keeps the page.
function onSubmit(login: LoginElement) {
  const handler = vi.fn((event: Event) => event.preventDefault());

  login.querySelector('form')!.addEventListener('submit', handler);

  return handler;
}

describe('the login', () => {
  it('shows only what is given: the brand, the heading, the submit button, the footer', async () => {
    const login = mount();

    await settle();
    expect(part(login, '.brand').hidden).toBe(true);
    expect(part(login, '.heading').textContent).toBe('');
    expect(part(login, '.submit').hidden).toBe(true);
    expect(part(login, '.providers').hidden).toBe(true);
    expect(part(login, '.footer').hidden).toBe(true);

    login.headline = 'Back Office';
    login.subheadline = 'Acme';
    login.heading = 'Sign in';
    login.submitLabel = 'Sign in';
    login.insertAdjacentHTML('beforeend', '<a slot="footer" href="#">Create an account</a>');
    await settle();
    expect(part(login, '.brand').hidden).toBe(false);
    expect(part(login, '.title').textContent).toBe('Back Office');
    expect(part(login, '.subtitle').textContent).toBe('Acme');
    expect(part(login, '.heading').textContent).toBe('Sign in');
    expect(part(login, '.submit').textContent).toBe('Sign in');
    expect(part(login, '.footer').hidden).toBe(false);
  });

  it('its submit button submits the app\'s form; so does Enter in a plain input', async () => {
    const login = mount({ 'submit-label': 'Sign in' });
    const handler = onSubmit(login);

    await settle();
    press(part(login, '.submit'));
    await settle();
    expect(handler).toHaveBeenCalledTimes(1);

    login.querySelector('input')!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true, cancelable: true }),
    );
    await settle();
    expect(handler).toHaveBeenCalledTimes(2);
  });

  it('submitting: a spinner in the button, no second submit; the error above it', async () => {
    const login = mount({ 'submit-label': 'Sign in', submitting: '' });
    const handler = onSubmit(login);

    await settle();
    expect(part(login, '.submit .spinner')).not.toBeNull();
    press(part(login, '.submit'));
    await settle();
    expect(handler).not.toHaveBeenCalled();

    login.submitting = false;
    login.error = 'Wrong user name or password.';
    expect(part(login, '.submit .spinner')).toBeNull();
    expect(part(login, '.card > .alert').textContent).toBe('Wrong user name or password.');
    expect(part(login, '.card > .alert').getAttribute('role')).toBe('alert');
  });

  it('the providers: buttons after an "or", only with signInWith; the clicked one runs, a failure shows', async () => {
    const login = mount({ 'submit-label': 'Sign in' });
    let fail: (reason: Error) => void = () => {};
    const signInWith = vi.fn((_id: string) =>
      new Promise<void>((_resolve, reject) => {
        fail = reject;
      })
    );

    login.providers = [{ id: 'acme', label: 'Acme ID' }, { id: 'other', label: 'Other', icon: 'url("x.svg")' }];
    await settle();
    expect(part(login, '.providers').hidden).toBe(true);

    login.signInWith = signInWith;
    await settle();
    expect(part(login, '.or').hidden).toBe(false);
    expect(parts(login, '.provider').map((button) => button.textContent)).toEqual([
      'Continue with Acme ID',
      'Continue with Other',
    ]);
    expect(part(login, '.provider-icon').style.backgroundImage).toContain('x.svg');

    press(parts(login, '.provider')[0]!);
    await settle();
    expect(signInWith).toHaveBeenCalledWith('acme');

    const [running, other] = parts(login, '.provider') as [
      HTMLElement & { disabled: boolean },
      HTMLElement & {
        disabled: boolean;
      },
    ];

    expect(running.querySelector('.spinner')).not.toBeNull();
    expect(other.disabled).toBe(true);
    expect((part(login, '.submit') as HTMLElement & { disabled: boolean }).disabled).toBe(true);

    fail(new Error('The provider is not reachable.'));
    await settle();
    expect(part(login, '.providers .alert').textContent).toBe('The provider is not reachable.');
    expect(parts(login, '.provider .spinner')).toHaveLength(0);

    fail = () => {};
    press(parts(login, '.provider')[1]!);
    await settle();
    fail(new Error(''));
    await settle();
    expect(part(login, '.providers .alert').textContent).toBe('The sign in failed. Please try again.');
  });

  it('no "or" without content of the app', async () => {
    const login = mount({}, '');

    login.providers = [{ id: 'acme', label: 'Acme ID' }];
    login.signInWith = () => {};
    await settle();
    expect(part(login, '.providers').hidden).toBe(false);
    expect(part(login, '.or').hidden).toBe(true);
  });

  it('properties set before the element is defined are taken over', () => {
    const login = document.createElement('test-login-late') as LoginElement;
    const signInWith = () => {};

    login.providers = [{ id: 'acme', label: 'Acme ID' }];
    login.signInWith = signInWith;
    document.body.append(login);
    customElements.define('test-login-late', class extends LoginElement {});

    expect(login.signInWith).toBe(signInWith);
    expect(parts(login, '.provider')).toHaveLength(1);
  });

  it('its texts in the provider\'s language', async () => {
    const provider = document.createElement('test-login-provider') as AppRootType;

    provider.i18n = {
      currentLocale: () => 'de',
      translate: (namespace, key, params) =>
        namespace === 'ui' && key === 'loginContinueWith' ? `Weiter mit ${String(params?.['provider'])}` : null,
    };

    const login = document.createElement('test-login') as LoginElement;

    login.providers = [{ id: 'acme', label: 'Acme ID' }];
    login.signInWith = () => {};
    provider.append(login);
    document.body.append(provider);
    await settle();
    expect(parts(login, '.provider').map((button) => button.textContent)).toEqual(['Weiter mit Acme ID']);
  });
});
