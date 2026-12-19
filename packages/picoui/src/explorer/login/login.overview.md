# Login

The login screen of an app: its brand, the app's form, the submit button and the buttons of identity providers. The
layout and the buttons are the element's; the form and what signing in means are the app's.

## Live demo

```html live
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
```

```ts live
import 'picoui/login';
import 'picoui/password-field';
import 'picoui/text-field';

document.querySelector('form')!.addEventListener('submit', (event) => event.preventDefault());
```

## When to use

- The sign-in page of an app, with a password, with identity providers, or with both.
- Any step of signing in that is a card on an empty screen: a tenant, a second factor.

When not:

- A screen that only says something (a session that expired): a [status view](#status-view) as a screen.
- A form inside the app: a [form layout](#form-layout) in a page or a dialog.

## Features

- **The app's form** in the card, with these fields. See [Form](#login/form).
- **Progress and error**: a spinner in the button while the app signs in, an alert when it failed. See
  [Progress and error](#login/progress-and-error).
- **Identity providers**: a button per provider, "Continue with …". See
  [Identity providers](#login/identity-providers).
- **Logo, footer and hint**: the app's brand and its small print. See
  [Logo, footer and hint](#login/logo-footer-and-hint).
- **Translated**: see [In another language](#login/in-another-language).

## Keyboard

| Key   | What it does                       |
| ----- | ---------------------------------- |
| Enter | In a field: submits the app's form |

## Good to know

- The app's form has no submit button of its own: the login's button submits it.
- The fields need `autocomplete="username"` and `"current-password"`, or a password manager may not fill them.
- There is nothing of OIDC in it: a provider's button calls the app's function, which does the rest.
- It is at least as high as the window; in a box the app sets its least height.
