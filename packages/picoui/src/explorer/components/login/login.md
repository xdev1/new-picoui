# Login

The login screen of an app: its brand, the app's form, the submit button and the buttons of identity providers. What
signing in means is the app's.

## Form

The app's `<form>` is the content. The button of the login (`submit-label`) submits it, and so does Enter in a field.

```html example
<div class="app-window">
  <ui-login headline="Back Office" subheadline="Acme Corporate" heading="Sign in" submit-label="Sign in">
    <form class="app-form">
      <ui-text-field name="username" label="User name" autocomplete="username" required></ui-text-field>
      <ui-password-field
        name="password"
        label="Password"
        autocomplete="current-password"
        required
      ></ui-password-field>
    </form>
  </ui-login>
</div>
<p>Signed in: <output>nobody</output></p>
```

```ts example
import 'picoui/login';
import 'picoui/password-field';
import 'picoui/text-field';

const form = document.querySelector('form')!;
const output = document.querySelector('output')!;

form.addEventListener('submit', (event) => {
  event.preventDefault();
  output.value = String(new FormData(form).get('username'));
});
```

```tsx example
import type { FormEvent } from 'react';
import { useState } from 'react';

import { Login, PasswordField, TextField } from 'picoui/react';

function Example() {
  const [user, setUser] = useState('nobody');

  const signIn = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUser(String(new FormData(event.currentTarget).get('username')));
  };

  return (
    <>
      <div className="app-window">
        <Login headline="Back Office" subheadline="Acme Corporate" heading="Sign in" submitLabel="Sign in">
          <form className="app-form" onSubmit={signIn}>
            <TextField name="username" label="User name" autoComplete="username" required />
            <PasswordField name="password" label="Password" autoComplete="current-password" required />
          </form>
        </Login>
      </div>
      <p>
        Signed in: <output>{user}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Login, PasswordField, TextField } from 'picoui/vue';

const userName = ref('');
const password = ref('');
const user = ref('nobody');
</script>

<template>
  <div class="app-window">
    <Login headline="Back Office" subheadline="Acme Corporate" heading="Sign in" submit-label="Sign in">
      <form class="app-form" @submit.prevent="user = userName">
        <TextField v-model="userName" name="username" label="User name" autocomplete="username" required />
        <PasswordField
          v-model="password"
          name="password"
          label="Password"
          autocomplete="current-password"
          required
        />
      </form>
    </Login>
  </div>
  <p>Signed in: <output>{{ user }}</output></p>
</template>
```

## Progress and error

While the app signs in, `submitting` shows a spinner in the button. The `error` says above the button why it failed. Here
it always does.

```html example
<div class="app-window">
  <ui-login headline="Back Office" heading="Sign in" submit-label="Sign in">
    <form class="app-form">
      <ui-text-field name="username" label="User name" value="anna"></ui-text-field>
      <ui-password-field name="password" label="Password" value="secret"></ui-password-field>
    </form>
  </ui-login>
</div>
```

```ts example
import 'picoui/login';
import 'picoui/password-field';
import 'picoui/text-field';

import { signIn } from './server.js';

const login = document.querySelector('ui-login')!;

document.querySelector('form')!.addEventListener('submit', async (event) => {
  event.preventDefault();
  login.error = '';
  login.submitting = true;

  try {
    await signIn();
  } catch {
    login.error = 'Wrong user name or password.';
  } finally {
    login.submitting = false;
  }
});
```

```tsx example
import type { FormEvent } from 'react';
import { useState } from 'react';

import { Login, PasswordField, TextField } from 'picoui/react';

import { signIn } from './server.js';

function Example() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await signIn();
    } catch {
      setError('Wrong user name or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app-window">
      <Login headline="Back Office" heading="Sign in" submitLabel="Sign in" submitting={submitting} error={error}>
        <form className="app-form" onSubmit={submit}>
          <TextField name="username" label="User name" defaultValue="anna" />
          <PasswordField name="password" label="Password" defaultValue="secret" />
        </form>
      </Login>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Login, PasswordField, TextField } from 'picoui/vue';

import { signIn } from './server.js';

const userName = ref('anna');
const password = ref('secret');
const submitting = ref(false);
const error = ref('');

async function submit() {
  error.value = '';
  submitting.value = true;

  try {
    await signIn();
  } catch {
    error.value = 'Wrong user name or password.';
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="app-window">
    <Login
      headline="Back Office"
      heading="Sign in"
      submit-label="Sign in"
      :submitting="submitting"
      :error="error"
    >
      <form class="app-form" @submit.prevent="submit">
        <TextField v-model="userName" name="username" label="User name" />
        <PasswordField v-model="password" name="password" label="Password" />
      </form>
    </Login>
  </div>
</template>
```

## Identity providers

Each of the `providers` is a button, which calls `signInWith` with its id. While the promise is pending, the button has a
spinner; the message of a rejected one shows as the error. "Acme ID" fails here.

```html example
<div class="app-window">
  <ui-login headline="Back Office" heading="Sign in"></ui-login>
</div>
<p>Signed in with: <output>nothing yet</output></p>
```

```ts example
import 'picoui/login';

import { acmeIcon, signInWith } from './server.js';

const login = document.querySelector('ui-login')!;
const output = document.querySelector('output')!;

login.providers = [
  { id: 'sso', label: 'SSO' },
  {
    id: 'acme',
    label: 'Acme ID',
    icon: acmeIcon,
  },
];

login.signInWith = async (providerId) => {
  await signInWith(providerId);
  output.value = providerId;
};
```

```tsx example
import { useState } from 'react';

import type { LoginProvider } from 'picoui/react';
import { Login } from 'picoui/react';

import { acmeIcon, signInWith } from './server.js';

const providers: LoginProvider[] = [
  { id: 'sso', label: 'SSO' },
  {
    id: 'acme',
    label: 'Acme ID',
    icon: acmeIcon,
  },
];

function Example() {
  const [provider, setProvider] = useState('nothing yet');

  const signIn = async (providerId: string) => {
    await signInWith(providerId);
    setProvider(providerId);
  };

  return (
    <>
      <div className="app-window">
        <Login headline="Back Office" heading="Sign in" providers={providers} signInWith={signIn} />
      </div>
      <p>
        Signed in with: <output>{provider}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { LoginProvider } from 'picoui/vue';
import { Login } from 'picoui/vue';

import { acmeIcon, signInWith } from './server.js';

const provider = ref('nothing yet');

const providers: LoginProvider[] = [
  { id: 'sso', label: 'SSO' },
  {
    id: 'acme',
    label: 'Acme ID',
    icon: acmeIcon,
  },
];

async function signIn(providerId: string) {
  await signInWith(providerId);
  provider.value = providerId;
}
</script>

<template>
  <div class="app-window">
    <Login headline="Back Office" heading="Sign in" :providers="providers" :sign-in-with="signIn" />
  </div>
  <p>Signed in with: <output>{{ provider }}</output></p>
</template>
```

## Logo, footer and hint

The slot `logo` replaces the default logo beside the `headline`. The `footer` is below a line, the `hint` below the card.

```html example
<div class="app-window">
  <ui-login headline="Back Office" heading="Reset the password" submit-label="Send the link">
    <svg slot="logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M8 15.5l4-7.5l4 7.5" />
    </svg>
    <form class="app-form">
      <ui-email-field name="email" label="Email" required></ui-email-field>
    </form>
    <span slot="footer">Not yet registered? Ask your administrator.</span>
    <span slot="hint">Version 1.2.3</span>
  </ui-login>
</div>
```

```ts example
import 'picoui/email-field';
import 'picoui/login';

document.querySelector('form')!.addEventListener('submit', (event) => event.preventDefault());
```

```tsx example
import { EmailField, Login } from 'picoui/react';

<div className="app-window">
  <Login
    headline="Back Office"
    heading="Reset the password"
    submitLabel="Send the link"
    logo={
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M8 15.5l4-7.5l4 7.5" />
      </svg>
    }
    footer="Not yet registered? Ask your administrator."
    hint="Version 1.2.3"
  >
    <form className="app-form" onSubmit={(event) => event.preventDefault()}>
      <EmailField name="email" label="Email" required />
    </form>
  </Login>
</div>;
```

```vue example
<script setup lang="ts">
import { EmailField, Login } from 'picoui/vue';
</script>

<template>
  <div class="app-window">
    <Login headline="Back Office" heading="Reset the password" submit-label="Send the link">
      <template #logo>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M8 15.5l4-7.5l4 7.5" />
        </svg>
      </template>
      <form class="app-form" @submit.prevent>
        <EmailField name="email" label="Email" required />
      </form>
      <template #footer>Not yet registered? Ask your administrator.</template>
      <template #hint>Version 1.2.3</template>
    </Login>
  </div>
</template>
```

## In another language

The texts beside the app's own ("or", the buttons of the `providers`) and the messages of the fields are in the language
of the app root. `germanI18n` is the app's `I18nAdapter`, here with the messages of `picoui/locales/de.json`.

```html example
<ui-app-root>
  <div class="app-window">
    <ui-login headline="Back Office" heading="Anmelden" submit-label="Anmelden">
      <form class="app-form">
        <ui-text-field name="username" label="Benutzername" required></ui-text-field>
        <ui-password-field name="password" label="Passwort" required></ui-password-field>
      </form>
    </ui-login>
  </div>
</ui-app-root>
```

```ts example
import 'picoui/app-root';
import 'picoui/login';
import 'picoui/password-field';
import 'picoui/text-field';

import { germanI18n } from '../../i18n.js';
import { signInWith } from './server.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;

const login = document.querySelector('ui-login')!;

login.providers = [{ id: 'sso', label: 'SSO' }];
login.signInWith = signInWith;

document.querySelector('form')!.addEventListener('submit', (event) => event.preventDefault());
```

```tsx example
import { AppRoot, Login, PasswordField, TextField } from 'picoui/react';

import { germanI18n } from '../../i18n.js';
import { signInWith } from './server.js';

const providers = [{ id: 'sso', label: 'SSO' }];

function Example() {
  return (
    <AppRoot i18n={germanI18n}>
      <div className="app-window">
        <Login
          headline="Back Office"
          heading="Anmelden"
          submitLabel="Anmelden"
          providers={providers}
          signInWith={signInWith}
        >
          <form className="app-form" onSubmit={(event) => event.preventDefault()}>
            <TextField name="username" label="Benutzername" required />
            <PasswordField name="password" label="Passwort" required />
          </form>
        </Login>
      </div>
    </AppRoot>
  );
}
```

```vue example
<script setup lang="ts">
import { AppRoot, Login, PasswordField, TextField } from 'picoui/vue';

import { germanI18n } from '../../i18n.js';
import { signInWith } from './server.js';

const providers = [{ id: 'sso', label: 'SSO' }];
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <div class="app-window">
      <Login
        headline="Back Office"
        heading="Anmelden"
        submit-label="Anmelden"
        :providers="providers"
        :sign-in-with="signInWith"
      >
        <form class="app-form" @submit.prevent>
          <TextField name="username" label="Benutzername" required />
          <PasswordField name="password" label="Passwort" required />
        </form>
      </Login>
    </div>
  </AppRoot>
</template>
```
