# Toasts

Short notes in a corner of the window, which go by themselves and do not interrupt the user.

## Live demo

```html live
<div class="app-buttons">
  <ui-button data-info>Info</ui-button>
  <ui-button data-success>Success</ui-button>
  <ui-button data-warn>Warning</ui-button>
  <ui-button data-error>Error</ui-button>
</div>
```

```ts live
import { createToastsController } from 'picoui';
import 'picoui/button';

const toasts = createToastsController();

function onClick(selector: string, action: () => void) {
  document.querySelector(selector)!.addEventListener('click', action);
}

onClick('[data-info]', () => toasts.info('The report is ready.'));
onClick('[data-success]', () => toasts.success('Your changes were saved.'));
onClick('[data-warn]', () => toasts.warn('Three files were skipped.'));
onClick('[data-error]', () => toasts.error('The server could not be reached.'));
```

## When to use

- What just happened, when the page does not show it itself: "Saved", "The message was archived".
- With one action that takes it back: "Undo".
- A task in the background, from loading to its result in the same toast.

When not:

- Something the user must read or answer: a dialog, see [Dialogs](#dialogs). A toast may go unseen.
- A field's error, or an error of a form: at the field, and in the form.
- Why a page is empty: a [status view](#status-view).

## Features

- **Types**: info, success, warning, error and loading. See [Messages](#toasts/messages).
- **Titles**: an own one, or the type's word by itself. See [Title](#toasts/title) and
  [Automatic titles](#toasts/automatic-titles).
- **Actions**: link buttons in the toast. See [Action](#toasts/action).
- **Loading and promises**: a toast replaced by its result. See [Loading](#toasts/loading) and
  [Promise](#toasts/promise).
- **Duration**: five seconds, another time, or until it is closed. See [Duration](#toasts/duration).
- **Own content** in place of a text. See [Content](#toasts/content).
- **Placement and look**: six places, three appearances, and the toasts as a pile that opens under the pointer. See
  [Placement](#toasts/placement), [Appearance](#toasts/appearance) and [Stacked](#toasts/stacked).
- **A limit** of toasts on screen: the oldest goes, or the new one waits. See [Limit](#toasts/limit).

## Good to know

- A toast is short: one sentence, at most one action. What needs more is a dialog.
- An action in a toast must not be the only way to it: the toast may be gone.
- The toasts have the theme and the language of the app root they are mounted in.
- React and Vue: `useToasts()`.

[Try its settings in the playground →](#toasts/playground): a control per setting of the controller, and a button per
type.
