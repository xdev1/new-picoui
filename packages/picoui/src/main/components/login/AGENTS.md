# The login

- `LoginElement` (`<ui-login>`): the login screen's
  layout (the card of `shared/screen-styles.ts`, at least the window's height; an app that shows it in a box sets its
  `min-height`) and its buttons. The app gives the form and owns it (its fields, its `submit` handler, its checks):
  logins differ too much for built-in fields (SSO only, a tenant, a second factor).
- The app's form uses this package's fields (`autocomplete="username"`, `"current-password"`): inputs in open shadow
  roots, which password managers are expected to handle; no light DOM workaround for them.
- Attributes: `headline`, `subheadline` (the brand, only with `headline`; the slot `logo`, else the default logo), `heading` (the view's), `submit-label`, `submitting`, `error`.
- The submit button (`submitLabel`; none when empty): this package's primary button (`internal-login-button-<n>`, the
  part `submit`), as wide as the card. It calls `requestSubmit()` on the app's form (the first `<form>` in the default
  slot, slotted or inside a slotted element); the form has no submit button of its own. Enter submits too: this
  package's fields by themselves, a plain `<input>` through the login's `keydown` listener.
- `submitting` (boolean): set by the app while its handler runs: a spinner in the button, no second submit, the
  providers disabled. `error`: why the sign in failed, an alert above the submit button; the app clears it.
- The providers (OIDC, SSO): `providers` (`LoginProvider`: `{ id, label, icon? }`, the icon a CSS image in its own
  colors, or a framework's, see "Icons and content") and `signInWith(id)` (`null`: no buttons; nothing of OIDC in the package). Outlined buttons "Continue with
  {provider}" below the submit button, after a line "or" when the app gave content. The clicked one shows a spinner
  while its promise is pending, the others and the submit button are disabled; a rejected promise shows its message
  below them (else `loginProviderFailed`). Plain verbs, not `onSignIn`: React takes an `on…` prop of a custom element
  as an event listener.
- Slots: the default one (the form), `logo`, `footer` (below a line, only when filled), `hint` (below the card).
- Texts: `loginContinueWith` (`{ provider }`), `loginOr`, `loginProviderFailed`.
- React: `Login` (its props as properties, also `providers` and `signInWith`; `logo`, `footer`, `hint` in a
  `<span slot>` each; `children` the app's form; `ref`); on the server nothing.
- Tests: `src/test/components/login/login.test.ts`, `src/test/react/app-frame-family.test.tsx`. Explorer: the page "Login" (`src/explorer/components/login/login.md`,
  see "Pages written in Markdown"; its made-up server `server.ts`: `signIn()` and the provider "Acme ID" always fail).
