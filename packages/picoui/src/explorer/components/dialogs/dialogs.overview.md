# Dialogs

Messages, questions and forms as promises: a call opens the dialog, and its result is the user's answer. No markup and
no state of open and closed in the app.

## Live demo

```html live
<div class="app-buttons">
  <ui-button data-info>Info</ui-button>
  <ui-button data-confirm>Confirm</ui-button>
  <ui-button data-delete danger>Delete</ui-button>
  <ui-button data-decide>Yes, No, Cancel</ui-button>
  <ui-button data-edit>Edit with Delete</ui-button>
  <ui-button data-person>Edit person</ui-button>
</div>
<template>
  <ui-form-layout>
    <ui-text-field name="name" label="Name" required></ui-text-field>
    <ui-email-field name="email" label="Email" required></ui-email-field>
    <ui-select-field name="role" label="Role" required>
      <ui-option value="viewer">Viewer</ui-option>
      <ui-option value="editor">Editor</ui-option>
      <ui-option value="admin">Admin</ui-option>
    </ui-select-field>
  </ui-form-layout>
</template>
```

```ts live
import { DialogsController } from 'picoui';
import 'picoui/button';
import 'picoui/email-field';
import 'picoui/form-layout';
import 'picoui/select-field';
import 'picoui/text-field';

import { loadPerson, updatePerson } from './server.js';

const dialogs = new DialogsController();

function onClick(selector: string, action: () => void) {
  document.querySelector(selector)!.addEventListener('click', action);
}

onClick('[data-info]', () =>
  dialogs.info({
    content: 'The report is ready.',
  }));
onClick('[data-confirm]', () =>
  dialogs.confirm({
    content: 'Send the invitation now?',
  }));
onClick('[data-delete]', () =>
  dialogs.confirm({
    critical: true,
    content: 'Delete the board for good?',
  }));
onClick('[data-decide]', () =>
  dialogs.decide({
    content: 'Save the changes before you leave?',
  }));
onClick('[data-edit]', () => {
  const name = document.createElement('ui-text-field');

  name.label = 'Name';
  name.name = 'name';
  name.value = 'Supervisory Board';

  return dialogs.form({
    title: 'Edit board',
    content: name,
    buttons: {
      confirm: 'Save',
      delete: { text: 'Delete', danger: true, validate: false },
    },
  });
});
onClick('[data-person]', async () => {
  // One surface from the click on: a spinner while the person is loaded, then the form.
  using scope = dialogs.scope();

  const person = await loadPerson();
  const content = document.querySelector('template')!.content.cloneNode(true) as DocumentFragment;

  for (const [name, value] of Object.entries(person)) {
    content.querySelector(`[name="${name}"]`)!.setAttribute('value', value);
  }

  // Open until the person is saved, a spinner in the button meanwhile.
  await scope.form({
    title: 'Edit person',
    content,
    buttons: { confirm: 'Save' },
    process: ({ data }) =>
      updatePerson({
        name: data.string('name', ''),
        email: data.string('email', ''),
        role: data.string('role', ''),
      }),
  });
});
```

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
- **Questions**: yes or no, a critical one in the danger look, a choice among own buttons, or one the user must
  answer. See [Confirm](#dialogs/confirm), [Critical confirm](#dialogs/critical-confirm), [Decide](#dialogs/decide)
  and [Decide: answer required](#dialogs/decide-answer-required).
- **Don't ask again**: a checkbox that the app remembers. See [Don't ask again](#dialogs/don-t-ask-again).
- **A prompt** for one text, with the part of it that is selected; it may do its work before it closes. See
  [Prompt](#dialogs/prompt) and [Prompt: saving](#dialogs/prompt-saving).
- **Forms**: these fields in the dialog, its answer their values; a question before the user's input is lost; a save
  that may fail, with the dialog still open, and its result in the answer. See [Form](#dialogs/form),
  [Form: unsaved changes](#dialogs/form-unsaved-changes), [Saving](#dialogs/saving), [Attempts](#dialogs/attempts)
  and [Create another](#dialogs/create-another).
- **A drawer** that slides in from the side, for a longer form. See [Drawer](#dialogs/drawer).
- **Progress** with a status, a bar and a cancel. See [Progress](#dialogs/progress).
- **A scope**: several dialogs with work between them, the page blocked from the first to the last. See [Scope](#dialogs/scope).

## Good to know

- A dialog never rejects: canceled and aborted are answers too, so there is no `try` around a question.
- The dialogs have the theme and the language of the app root they are mounted in.
- A form dialog confirms only when its fields are valid.
- React and Vue: `useDialogs()`; the content of a dialog is then anything the framework renders.

[Try its settings in the playground →](#dialogs/playground): a control per setting of a dialog, and a button that opens
it.
