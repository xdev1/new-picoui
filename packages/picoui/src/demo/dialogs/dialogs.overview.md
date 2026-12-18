# Dialogs

Messages, questions and forms as promises: a call opens the dialog, and its result is the user's answer. No markup and
no state of open and closed in the app.

## When to use

- A question the user must answer before the app goes on: "Delete this board?".
- A message that must be read: an error that stops the work.
- A short form on top of a page: a new record, a rename.
- A long task that blocks the app, with its progress and a way to cancel it.

When not:

- A note that something worked: a toast, see [Toasts](#toasts). A dialog interrupts, a toast does not.
- A form that is the page's content, or a long one: a page of its own.
- A field's error: the field shows it itself.

## Features

- **Messages**: info, success, warning and error. See [Messages](#dialogs/messages).
- **Questions**: yes or no, a critical one in the danger look, or a choice among own buttons. See
  [Confirm](#dialogs/confirm), [Critical confirm](#dialogs/critical-confirm) and [Decide](#dialogs/decide).
- **Don't ask again**: a checkbox that the app remembers. See [Don't ask again](#dialogs/don-t-ask-again).
- **A prompt** for one text. See [Prompt](#dialogs/prompt).
- **Forms**: these fields in the dialog, its answer their values; a submit the server may reject, with the dialog
  still open. See [Form](#dialogs/form), [Saving](#dialogs/saving) and [Create another](#dialogs/create-another).
- **A drawer** that slides in from the side, for a longer form. See [Drawer](#dialogs/drawer).
- **Progress** with a status, a bar and a cancel. See [Progress](#dialogs/progress).
- **A scope**: several dialogs with work between them, the page blocked from the first to the last. See [Scope](#dialogs/scope).

## Good to know

- A dialog never rejects: canceled and aborted are answers too, so there is no `try` around a question.
- The dialogs have the theme and the language of the app root they are mounted in.
- A form dialog confirms only when its fields are valid.
- React and Vue: `useDialogs()`; the content of a dialog is then anything the framework renders.
