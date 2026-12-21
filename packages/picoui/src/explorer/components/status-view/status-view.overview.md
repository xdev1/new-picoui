# Status view

Why there is nothing to show, or nothing else: an icon, a heading, a message and a button. Inline in a page, or as a
screen of its own.

## Live demo

```html live
<ui-status-view kind="no-results" action-label="Clear the filters"></ui-status-view>
```

## When to use

- An empty list or a search without results, with what to do next.
- A page that is not found, not allowed, expired or in maintenance.
- An error that leaves nothing to show, with a button to try again.

When not:

- A short note about something that worked or failed, while the page stays: a toast, see [Toasts](#toasts).
- A question to the user: a dialog, see [Dialogs](#dialogs).
- A field's error: the field shows it itself.

## Features

- **Kinds**: seven presets with their icon and texts: `empty`, `no-results`, `not-found`, `forbidden`, `expired`,
  `maintenance` and `error`. See [Kinds](#status-view/kinds).
- **Own texts**: a heading and a message of the app's. See [Own texts](#status-view/own-texts).
- **An action**: one primary button, with its event. See [Action](#status-view/action).
- **More content**: anything of the app's below the message. See [More content](#status-view/more-content).
- **A whole screen**: a card in the middle, with the app's brand. See [A whole screen](#status-view/a-whole-screen).
- **Translated**: the presets' texts follow the app's language. See
  [In another language](#status-view/in-another-language).

## Good to know

- Every part shows only when it is given; without a kind and texts it shows nothing.
- As a screen it fills its container: the app gives the height (`100dvh` for the window).
- The message says what the user can do, not only what went wrong.
