import 'picoui/login';
import 'picoui/password-field';
import 'picoui/text-field';

import { APP_TITLE } from './app-title.js';
import { translateIn } from './i18n.js';
import type { Account, Session } from './session.js';

export type { SignIn };
export { createSignIn };

type SignIn = {
  readonly element: HTMLElement;
  /** Shows the sign-in until somebody signed in; `isAgain`: their session has ended. */
  readonly ask: (isAgain: boolean) => Promise<Account>;
};

const failures = {
  400: 'signInWrong',
  401: 'signInWrong',
  403: 'signInLocked',
  429: 'signInTooOften',
} as const;

/** The sign-in: a dialog as large as the window, so it also covers a running app and its dialogs. */
function createSignIn(session: Session): SignIn {
  const dialog = document.createElement('dialog');
  const login = document.createElement('ui-login');
  const form = document.createElement('form');
  const layout = document.createElement('ui-form-layout');
  const name = document.createElement('ui-text-field');
  const password = document.createElement('ui-password-field');

  let onSignedIn: (account: Account) => void = () => {};

  const signIn = async () => {
    const t = translateIn(session.locale);

    login.error = '';
    login.submitting = true;

    try {
      const response = await fetch('/api/session', {
        method: 'POST',
        body: JSON.stringify({ login: name.value, password: password.value }),
      });

      if (response.ok) {
        const account = await response.json() as Account;

        form.reset();
        dialog.close();
        onSignedIn(account);
      } else {
        login.error = t(failures[response.status as keyof typeof failures] ?? 'signInFailed');
      }
    } catch {
      login.error = t('signInFailed');
    } finally {
      login.submitting = false;
    }
  };

  dialog.className = 'sign-in';
  dialog.setAttribute('closedby', 'none');

  login.headline = APP_TITLE;

  name.name = 'login';
  name.autocomplete = 'username';
  name.required = true;
  password.name = 'password';
  password.autocomplete = 'current-password';
  password.required = true;

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    if (!login.submitting) {
      void signIn();
    }
  });

  layout.append(name, password);
  form.append(layout);
  login.append(form);
  dialog.append(login);

  if (import.meta.env.DEV) {
    const hint = document.createElement('span');

    // The user of `src/server/dev-server.ts`.
    hint.slot = 'hint';
    hint.textContent = 'ada / ada';
    login.append(hint);
  }

  return {
    element: dialog,
    ask: (isAgain) => {
      const t = translateIn(session.locale);

      login.subheadline = t('subheadline');
      login.heading = t(isAgain ? 'signInAgain' : 'signIn');
      login.submitLabel = t('signIn');
      name.label = t('userName');
      password.label = t('password');
      dialog.ariaLabel = t('signIn');
      dialog.showModal();
      name.focus();

      return new Promise((resolve) => {
        onSignedIn = resolve;
      });
    },
  };
}
