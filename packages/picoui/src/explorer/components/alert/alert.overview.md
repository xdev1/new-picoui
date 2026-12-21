# Alert

A message in the page's flow, in the color and with the icon of its tone; as a banner, a strip across an app.

## Live demo

```html live
<ui-stack style="max-width: 36rem">
  <ui-alert tone="warning" heading="Not approved yet">
    The minutes can still be changed.
    <ui-button slot="actions" type="button" size="small">Approve</ui-button>
  </ui-alert>
  <ui-alert tone="success">The minutes were approved on December 16.</ui-alert>
</ui-stack>
```

## When to use

- Something the user should know about what is shown: a record's state, why an action is not possible.
- What went wrong with a whole form or page, where no single field is to blame.
- A message of the whole app, as a banner: maintenance, a test system.

When not:

- A message about what the user just did, which goes by itself: see [Toasts](#toasts).
- Something that needs an answer before the user goes on: see [Dialogs](#dialogs).
- A field's error: the field's own `error`.
- Nothing to show at all (an empty list, not found): see [Status view](#status-view).

## Features

- **Four tones**, each with its color and icon. See [Tones](#alert/tones).
- **A heading** above the message. See [Heading](#alert/heading).
- **Actions** at its end. See [Actions](#alert/actions).
- **A banner** across an app. See [Banner](#alert/banner).
- **A close button**. See [Closable](#alert/closable).

## Good to know

- It stays until the app takes it away, or the user where it is `closable`.
- A screen reader announces it when it appears: a warning and a danger at once, the other tones politely.
- The message says what the tone means: nothing depends on the color or the icon alone.
