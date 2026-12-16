import type { FormEvent } from 'react';
import { useState } from 'react';

import type { LoginProvider } from '../../main/react/index.js';
import { AppRoot, Checkbox, Login, PasswordField, TextField } from '../../main/react/index.js';
import { reactRootElement } from './react-root-element.js';

export { LoginReactDemo };

const svgUrl = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// A made-up provider's logo, in its own colors.
const ACME_ICON = svgUrl(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><circle cx='12' cy='12' r='10' fill='#1971c2'/><path d='M7 16l5-9l5 9' fill='none' stroke='#fff' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/></svg>`,
);

const PROVIDERS: readonly LoginProvider[] = [{ id: 'acme', label: 'Acme ID', icon: ACME_ICON }, {
  id: 'sso',
  label: 'SSO',
}];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function Demo() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState('Not signed in');

  const signInWith = async (id: string) => {
    await wait(1200);

    if (id === 'acme') {
      throw new Error('Acme ID is not reachable right now.');
    }

    setResult(`Signed in with ${id}`);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);

    setError('');

    if (!form.checkValidity()) {
      form.reportValidity();

      return;
    }

    setSubmitting(true);
    void wait(1200).then(() => {
      setSubmitting(false);

      if (data.get('password') === 'wrong') {
        setError('Wrong user name or password.');
      } else {
        setResult(`Signed in as ${String(data.get('username'))}${data.has('remember') ? ' (remembered)' : ''}`);
      }
    });
  };

  return (
    <>
      <p className="ui-note">
        <code>Login</code>: the login screen's layout and buttons; the form is the app's (here this package's fields).
        Any user name signs in; the password <code>wrong</code> fails. "Acme ID" fails after a moment.
      </p>
      <div className="login-demo__frame">
        <Login
          className="login-demo__login"
          headline="Back Office"
          subheadline="Acme Corporate"
          heading="Sign in"
          submitLabel="Sign in"
          submitting={submitting}
          error={error}
          providers={PROVIDERS}
          signInWith={signInWith}
          footer={
            <>
              Not yet registered? <a href="#login">Create an account</a>
            </>
          }
          hint="Version 1.2.3"
        >
          <form className="ui-stack" noValidate onSubmit={submit}>
            <TextField name="username" label="User name" autoComplete="username" required />
            <PasswordField name="password" label="Password" autoComplete="current-password" required />
            <Checkbox name="remember" label="Remember me" />
          </form>
        </Login>
      </div>
      <output className="ui-result">{result}</output>
    </>
  );
}

// The React side of the page "Login": the Vanilla side's made-up sign in with `Login`.
const LoginReactDemo = reactRootElement(() => (
  <AppRoot>
    <Demo />
  </AppRoot>
));
