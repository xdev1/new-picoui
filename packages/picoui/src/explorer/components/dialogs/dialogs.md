# Dialogs

Messages, questions and forms as promises: a call opens the dialog, its result is the user's answer. The dialogs have the
theme and the language of the app root around them.

## Element

For a dialog of your own: `<ui-dialog>`, the element the dialogs above are built on. `open` shows it; its content is the
body, `footer` its buttons. A submit button there submits the body's form; Escape and × close it.

```html example
<ui-button data-open>Rename board</ui-button>
<p>Name: <output>Roadmap</output></p>
<ui-dialog heading="Rename board">
  <form>
    <ui-text-field name="name" label="Name" value="Roadmap" required></ui-text-field>
  </form>
  <ui-button slot="footer" type="button" data-cancel>Cancel</ui-button>
  <ui-button slot="footer" variant="primary">Rename</ui-button>
</ui-dialog>
```

```ts example
import 'picoui/button';
import 'picoui/dialog';
import 'picoui/text-field';

const dialog = document.querySelector('ui-dialog')!;
const form = dialog.querySelector('form')!;
const output = document.querySelector('output')!;

document.querySelector('[data-open]')!.addEventListener('click', () => (dialog.open = true));
dialog.querySelector('[data-cancel]')!.addEventListener('click', () => (dialog.open = false));

form.addEventListener('submit', (event) => {
  event.preventDefault();
  output.value = String(new FormData(form).get('name'));
  dialog.open = false;
});
```

```tsx example
import { useState } from 'react';

import { Button, Dialog, TextField } from 'picoui/react';

function Example() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('Roadmap');

  return (
    <>
      <Button onClick={() => setOpen(true)}>Rename board</Button>
      <p>
        Name: <output>{name}</output>
      </p>
      <Dialog
        heading="Rename board"
        open={open}
        onToggle={setOpen}
        footer={
          <>
            <Button type="button" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary">Rename</Button>
          </>
        }
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setName(String(new FormData(event.currentTarget).get('name')));
            setOpen(false);
          }}
        >
          <TextField name="name" label="Name" defaultValue={name} required />
        </form>
      </Dialog>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, Dialog, TextField } from 'picoui/vue';

const open = ref(false);
const name = ref('Roadmap');

function rename(event: SubmitEvent) {
  name.value = String(new FormData(event.target as HTMLFormElement).get('name'));
  open.value = false;
}
</script>

<template>
  <Button @click="open = true">Rename board</Button>
  <p>Name: <output>{{ name }}</output></p>
  <Dialog v-model:open="open" heading="Rename board">
    <form @submit.prevent="rename">
      <TextField name="name" label="Name" :model-value="name" required />
    </form>
    <template #footer>
      <Button type="button" @click="open = false">Cancel</Button>
      <Button variant="primary">Rename</Button>
    </template>
  </Dialog>
</template>
```

## Element: unsaved changes

The user's request to close it (Escape, ×, a click on the backdrop with `closedby="any"`) is the `cancel` event. Canceled,
the dialog stays open: here while the note has changes, until they are discarded.

```html example
<ui-button data-open>Edit note</ui-button>
<ui-dialog heading="Note" closedby="any">
  <ui-textarea-field label="Text" value="Call the printer."></ui-textarea-field>
  <ui-alert tone="warning" heading="Unsaved changes" hidden>
    Save them, or close again to discard them.
  </ui-alert>
  <ui-button slot="footer" variant="primary" type="button" data-save>Save</ui-button>
</ui-dialog>
```

```ts example
import 'picoui/alert';
import 'picoui/button';
import 'picoui/dialog';
import 'picoui/textarea-field';

const dialog = document.querySelector('ui-dialog')!;
const field = dialog.querySelector('ui-textarea-field')!;
const warning = dialog.querySelector('ui-alert')!;
let saved = field.value;

document.querySelector('[data-open]')!.addEventListener('click', () => {
  field.value = saved;
  warning.hidden = true;
  dialog.open = true;
});

dialog.addEventListener('cancel', (event) => {
  if (field.value !== saved && warning.hidden) {
    event.preventDefault();
    warning.hidden = false;
  }
});

dialog.querySelector('[data-save]')!.addEventListener('click', () => {
  saved = field.value;
  dialog.open = false;
});
```

```tsx example
import { useState } from 'react';

import { Alert, Button, Dialog, TextareaField } from 'picoui/react';

function Example() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState('Call the printer.');
  const [text, setText] = useState(saved);
  const [warned, setWarned] = useState(false);

  const edit = () => {
    setText(saved);
    setWarned(false);
    setOpen(true);
  };

  return (
    <>
      <Button onClick={edit}>Edit note</Button>
      <Dialog
        heading="Note"
        closedBy="any"
        open={open}
        onToggle={setOpen}
        onCancel={(event) => {
          if (text !== saved && !warned) {
            event.preventDefault();
            setWarned(true);
          }
        }}
        footer={
          <Button
            variant="primary"
            type="button"
            onClick={() => {
              setSaved(text);
              setOpen(false);
            }}
          >
            Save
          </Button>
        }
      >
        <TextareaField label="Text" value={text} onChange={setText} />
        {warned && (
          <Alert tone="warning" heading="Unsaved changes">
            Save them, or close again to discard them.
          </Alert>
        )}
      </Dialog>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Alert, Button, Dialog, TextareaField } from 'picoui/vue';

const open = ref(false);
const saved = ref('Call the printer.');
const text = ref(saved.value);
const warned = ref(false);

function edit() {
  text.value = saved.value;
  warned.value = false;
  open.value = true;
}

function onCancel(event: Event) {
  if (text.value !== saved.value && !warned.value) {
    event.preventDefault();
    warned.value = true;
  }
}

function save() {
  saved.value = text.value;
  open.value = false;
}
</script>

<template>
  <Button @click="edit">Edit note</Button>
  <Dialog v-model:open="open" heading="Note" closedby="any" @cancel="onCancel">
    <TextareaField v-model="text" label="Text" />
    <Alert v-if="warned" tone="warning" heading="Unsaved changes">
      Save them, or close again to discard them.
    </Alert>
    <template #footer>
      <Button variant="primary" type="button" @click="save">Save</Button>
    </template>
  </Dialog>
</template>
```

## Messages

A message has one button. `info`, `success`, `warn` and `error` differ in their icon and their title; an error can have
`details`.

```html example
<ui-button data-info>Info</ui-button>
<ui-button data-success>Success</ui-button>
<ui-button data-warn>Warning</ui-button>
<ui-button data-error>Error</ui-button>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/button';

const dialogs = new DialogsController();

function onClick(selector: string, action: () => void) {
  document.querySelector(selector)!.addEventListener('click', action);
}

onClick('[data-info]', () =>
  dialogs.info({
    content: 'The report is ready.',
  }));
onClick('[data-success]', () =>
  dialogs.success({
    content: 'Your changes were saved.',
  }));
onClick('[data-warn]', () =>
  dialogs.warn({
    content: 'Three files were skipped.',
  }));
onClick(
  '[data-error]',
  () =>
    dialogs.error({
      content: 'The server could not be reached.',
      details: 'GET /api/report 503',
    }),
);
```

```tsx example
import { Button, useDialogs } from 'picoui/react';

function Example() {
  const dialogs = useDialogs();

  return (
    <>
      <Button onClick={() => dialogs.info({ content: 'The report is ready.' })}>Info</Button>{' '}
      <Button onClick={() => dialogs.success({ content: 'Your changes were saved.' })}>Success</Button>{' '}
      <Button onClick={() => dialogs.warn({ content: 'Three files were skipped.' })}>Warning</Button>{' '}
      <Button
        onClick={() =>
          dialogs.error({
            content: 'The server could not be reached.',
            details: 'GET /api/report 503',
          })}
      >
        Error
      </Button>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { Button, useDialogs } from 'picoui/vue';

const dialogs = useDialogs();
</script>

<template>
  <div class="app-buttons">
    <Button @click="dialogs.info({ content: 'The report is ready.' })">Info</Button>
    <Button @click="dialogs.success({ content: 'Your changes were saved.' })">Success</Button>
    <Button @click="dialogs.warn({ content: 'Three files were skipped.' })">Warning</Button>
    <Button
      @click="dialogs.error({ content: 'The server could not be reached.', details: 'GET /api/report 503' })"
    >
      Error
    </Button>
  </div>
</template>
```

## Confirm

A question with two buttons. `canceled` says whether the user backed out, by Cancel, Escape or the close button.

```html example
<ui-button>Send</ui-button>
<p>Result: <output>–</output></p>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/button';

const dialogs = new DialogsController();
const output = document.querySelector('output')!;

document.querySelector('ui-button')!.addEventListener('click', async () => {
  const answer = await dialogs.confirm({
    content: 'Send the invitation now?',
  });

  output.value = answer.canceled ? 'Not sent' : 'Sent';
});
```

```tsx example
import { useState } from 'react';

import { Button, useDialogs } from 'picoui/react';

function Example() {
  const dialogs = useDialogs();
  const [result, setResult] = useState('–');

  const send = async () => {
    const answer = await dialogs.confirm({
      content: 'Send the invitation now?',
    });

    setResult(answer.canceled ? 'Not sent' : 'Sent');
  };

  return (
    <>
      <Button onClick={send}>Send</Button>
      <p>
        Result: <output>{result}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, useDialogs } from 'picoui/vue';

const dialogs = useDialogs();
const result = ref('–');

async function send() {
  const answer = await dialogs.confirm({
    content: 'Send the invitation now?',
  });

  result.value = answer.canceled ? 'Not sent' : 'Sent';
}
</script>

<template>
  <Button @click="send">Send</Button>
  <p>Result: <output>{{ result }}</output></p>
</template>
```

## Critical confirm

For what cannot be undone: `critical` makes the button red. `buttons` gives the buttons their texts, so they say what they
do.

```html example
<ui-button>Delete project</ui-button>
<p>Result: <output>–</output></p>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/button';

const dialogs = new DialogsController();
const output = document.querySelector('output')!;

document.querySelector('ui-button')!.addEventListener('click', async () => {
  const answer = await dialogs.confirm({
    critical: true,
    title: 'Delete project',
    content: 'The project and its 12 files are deleted for good.',
    buttons: { confirm: 'Delete' },
  });

  output.value = answer.canceled ? 'Kept' : 'Deleted';
});
```

```tsx example
import { useState } from 'react';

import { Button, useDialogs } from 'picoui/react';

function Example() {
  const dialogs = useDialogs();
  const [result, setResult] = useState('–');

  const remove = async () => {
    const answer = await dialogs.confirm({
      critical: true,
      title: 'Delete project',
      content: 'The project and its 12 files are deleted for good.',
      buttons: { confirm: 'Delete' },
    });

    setResult(answer.canceled ? 'Kept' : 'Deleted');
  };

  return (
    <>
      <Button onClick={remove}>Delete project</Button>
      <p>
        Result: <output>{result}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, useDialogs } from 'picoui/vue';

const dialogs = useDialogs();
const result = ref('–');

async function remove() {
  const answer = await dialogs.confirm({
    critical: true,
    title: 'Delete project',
    content: 'The project and its 12 files are deleted for good.',
    buttons: { confirm: 'Delete' },
  });

  result.value = answer.canceled ? 'Kept' : 'Deleted';
}
</script>

<template>
  <Button @click="remove">Delete project</Button>
  <p>Result: <output>{{ result }}</output></p>
</template>
```

## Decide

A question with Yes and No, and Cancel besides. Any other key in `buttons` adds a button of your own; the answer's `action`
is the key of the button.

```html example
<ui-button>Close</ui-button>
<p>Result: <output>–</output></p>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/button';

const dialogs = new DialogsController();
const output = document.querySelector('output')!;

document.querySelector('ui-button')!.addEventListener('click', async () => {
  const answer = await dialogs.decide({
    content: 'Save your changes before closing?',
    buttons: {
      later: { text: 'Ask later', variant: 'link' },
    },
  });

  output.value = answer.canceled ? 'Canceled' : answer.action;
});
```

```tsx example
import { useState } from 'react';

import { Button, useDialogs } from 'picoui/react';

function Example() {
  const dialogs = useDialogs();
  const [result, setResult] = useState('–');

  const close = async () => {
    const answer = await dialogs.decide({
      content: 'Save your changes before closing?',
      buttons: {
        later: { text: 'Ask later', variant: 'link' },
      },
    });

    setResult(answer.canceled ? 'Canceled' : answer.action);
  };

  return (
    <>
      <Button onClick={close}>Close</Button>
      <p>
        Result: <output>{result}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, useDialogs } from 'picoui/vue';

const dialogs = useDialogs();
const result = ref('–');

async function close() {
  const answer = await dialogs.decide({
    content: 'Save your changes before closing?',
    buttons: {
      later: { text: 'Ask later', variant: 'link' },
    },
  });

  result.value = answer.canceled ? 'Canceled' : answer.action;
}
</script>

<template>
  <Button @click="close">Close</Button>
  <p>Result: <output>{{ result }}</output></p>
</template>
```

## Decide: answer required

With `answerRequired` the question must be answered: no Cancel, no close button, and Escape does nothing. So the answer
is one of the two, here what becomes of an unsent message.

```html example
<ui-button>Close message</ui-button>
<p>Result: <output>–</output></p>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/button';

const dialogs = new DialogsController();
const output = document.querySelector('output')!;

document.querySelector('ui-button')!.addEventListener('click', async () => {
  const answer = await dialogs.decide({
    title: 'Unsent message',
    content: 'Keep the message as a draft?',
    answerRequired: true,
  });

  // Canceled is only an abort here: the user cannot leave the question open.
  if (!answer.canceled) {
    output.value = answer.action === 'confirm' ? 'Kept as a draft' : 'Deleted';
  }
});
```

```tsx example
import { useState } from 'react';

import { Button, useDialogs } from 'picoui/react';

function Example() {
  const dialogs = useDialogs();
  const [result, setResult] = useState('–');

  const close = async () => {
    const answer = await dialogs.decide({
      title: 'Unsent message',
      content: 'Keep the message as a draft?',
      answerRequired: true,
    });

    // Canceled is only an abort here: the user cannot leave the question open.
    if (!answer.canceled) {
      setResult(answer.action === 'confirm' ? 'Kept as a draft' : 'Deleted');
    }
  };

  return (
    <>
      <Button onClick={close}>Close message</Button>
      <p>
        Result: <output>{result}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, useDialogs } from 'picoui/vue';

const dialogs = useDialogs();
const result = ref('–');

async function close() {
  const answer = await dialogs.decide({
    title: 'Unsent message',
    content: 'Keep the message as a draft?',
    answerRequired: true,
  });

  // Canceled is only an abort here: the user cannot leave the question open.
  if (!answer.canceled) {
    result.value = answer.action === 'confirm' ? 'Kept as a draft' : 'Deleted';
  }
}
</script>

<template>
  <Button @click="close">Close message</Button>
  <p>Result: <output>{{ result }}</output></p>
</template>
```

## Don't ask again

With `dontAskAgain` a question has a checkbox, and its answer says whether the user checked it. The app keeps that with
the user's settings (here in a variable), and no longer asks.

```html example
<ui-button data-archive>Archive</ui-button>
<ui-button data-reset variant="subtle">Ask again</ui-button>
<p>Result: <output>–</output></p>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/button';

const dialogs = new DialogsController();
const output = document.querySelector('output')!;
let skipQuestion = false;

document.querySelector('[data-archive]')!.addEventListener('click', async () => {
  if (!skipQuestion) {
    const answer = await dialogs.confirm({
      content: 'Archive this message?',
      dontAskAgain: true,
    });

    if (answer.canceled) {
      output.value = 'Not archived';

      return;
    }

    skipQuestion = answer.dontAskAgain;
  }

  output.value = 'Archived';
});

document.querySelector('[data-reset]')!.addEventListener('click', () => {
  skipQuestion = false;
  output.value = 'The question is asked again';
});
```

```tsx example
import { useState } from 'react';

import { Button, useDialogs } from 'picoui/react';

function Example() {
  const dialogs = useDialogs();
  const [skipQuestion, setSkipQuestion] = useState(false);
  const [result, setResult] = useState('–');

  const archive = async () => {
    if (!skipQuestion) {
      const answer = await dialogs.confirm({
        content: 'Archive this message?',
        dontAskAgain: true,
      });

      if (answer.canceled) {
        setResult('Not archived');

        return;
      }

      setSkipQuestion(answer.dontAskAgain);
    }

    setResult('Archived');
  };

  const reset = () => {
    setSkipQuestion(false);
    setResult('The question is asked again');
  };

  return (
    <>
      <Button onClick={archive}>Archive</Button> <Button variant="subtle" onClick={reset}>Ask again</Button>
      <p>
        Result: <output>{result}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, useDialogs } from 'picoui/vue';

const dialogs = useDialogs();
const skipQuestion = ref(false);
const result = ref('–');

async function archive() {
  if (!skipQuestion.value) {
    const answer = await dialogs.confirm({
      content: 'Archive this message?',
      dontAskAgain: true,
    });

    if (answer.canceled) {
      result.value = 'Not archived';

      return;
    }

    skipQuestion.value = answer.dontAskAgain;
  }

  result.value = 'Archived';
}

function reset() {
  skipQuestion.value = false;
  result.value = 'The question is asked again';
}
</script>

<template>
  <div class="app-buttons">
    <Button @click="archive">Archive</Button>
    <Button variant="subtle" @click="reset">Ask again</Button>
  </div>
  <p>Result: <output>{{ result }}</output></p>
</template>
```

## Prompt

Asks for one text: the answer's `value`. `selection` says what of the text is selected when the dialog opens, as two
positions between its characters: here the name without its extension, so typing keeps ".pdf". Without it, all of the
text.

```html example
<ui-button>Rename</ui-button>
<p>Result: <output>–</output></p>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/button';

const dialogs = new DialogsController();
const output = document.querySelector('output')!;

document.querySelector('ui-button')!.addEventListener('click', async () => {
  const answer = await dialogs.prompt({
    title: 'Rename file',
    label: 'Name',
    value: 'report.pdf',
    selection: [0, 6],
    required: true,
    buttons: { confirm: 'Rename' },
  });

  output.value = answer.canceled ? 'Not renamed' : answer.value;
});
```

```tsx example
import { useState } from 'react';

import { Button, useDialogs } from 'picoui/react';

function Example() {
  const dialogs = useDialogs();
  const [result, setResult] = useState('–');

  const rename = async () => {
    const answer = await dialogs.prompt({
      title: 'Rename file',
      label: 'Name',
      value: 'report.pdf',
      selection: [0, 6],
      required: true,
      buttons: { confirm: 'Rename' },
    });

    setResult(answer.canceled ? 'Not renamed' : answer.value);
  };

  return (
    <>
      <Button onClick={rename}>Rename</Button>
      <p>
        Result: <output>{result}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, useDialogs } from 'picoui/vue';

const dialogs = useDialogs();
const result = ref('–');

async function rename() {
  const answer = await dialogs.prompt({
    title: 'Rename file',
    label: 'Name',
    value: 'report.pdf',
    selection: [0, 6],
    required: true,
    buttons: { confirm: 'Rename' },
  });

  result.value = answer.canceled ? 'Not renamed' : answer.value;
}
</script>

<template>
  <Button @click="rename">Rename</Button>
  <p>Result: <output>{{ result }}</output></p>
</template>
```

## Prompt: saving

With `process` the prompt does its work before it closes, like a form: it stays open, its button spinning, until the
file is renamed, and keeps the text when that fails. The name "taken.pdf" fails here.

```html example
<ui-button>Rename</ui-button>
<p>Result: <output>–</output></p>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/button';

import { renameFile } from './server.js';

const dialogs = new DialogsController();
const output = document.querySelector('output')!;

document.querySelector('ui-button')!.addEventListener('click', async () => {
  const answer = await dialogs.prompt({
    title: 'Rename file',
    label: 'Name',
    value: 'report.pdf',
    required: true,
    buttons: { confirm: 'Rename' },
    process: ({ value, signal }) => renameFile(value, signal),
    errorText: (error) => (error instanceof Error ? error.message : String(error)),
  });

  output.value = answer.canceled ? 'Not renamed' : answer.value;
});
```

```tsx example
import { useState } from 'react';

import { Button, useDialogs } from 'picoui/react';

import { renameFile } from './server.js';

function Example() {
  const dialogs = useDialogs();
  const [result, setResult] = useState('–');

  const rename = async () => {
    const answer = await dialogs.prompt({
      title: 'Rename file',
      label: 'Name',
      value: 'report.pdf',
      required: true,
      buttons: { confirm: 'Rename' },
      process: ({ value, signal }) => renameFile(value, signal),
      errorText: (error) => (error instanceof Error ? error.message : String(error)),
    });

    setResult(answer.canceled ? 'Not renamed' : answer.value);
  };

  return (
    <>
      <Button onClick={rename}>Rename</Button>
      <p>
        Result: <output>{result}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, useDialogs } from 'picoui/vue';

import { renameFile } from './server.js';

const dialogs = useDialogs();
const result = ref('–');

async function rename() {
  const answer = await dialogs.prompt({
    title: 'Rename file',
    label: 'Name',
    value: 'report.pdf',
    required: true,
    buttons: { confirm: 'Rename' },
    process: ({ value, signal }) => renameFile(value, signal),
    errorText: (error) => (error instanceof Error ? error.message : String(error)),
  });

  result.value = answer.canceled ? 'Not renamed' : answer.value;
}
</script>

<template>
  <Button @click="rename">Rename</Button>
  <p>Result: <output>{{ result }}</output></p>
</template>
```

## Form

A dialog with your own fields. It confirms only when the fields are valid; the answer's `data` has the fields' values by their
names.

```html example
<ui-button>New person</ui-button>
<p>Result: <output>–</output></p>
<template>
  <ui-form-layout>
    <ui-text-field name="name" label="Name" required></ui-text-field>
    <ui-email-field name="email" label="Email"></ui-email-field>
  </ui-form-layout>
</template>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/button';
import 'picoui/email-field';
import 'picoui/form-layout';
import 'picoui/text-field';

const dialogs = new DialogsController();
const output = document.querySelector('output')!;
const fields = document.querySelector('template')!;

document.querySelector('ui-button')!.addEventListener('click', async () => {
  const answer = await dialogs.form({
    title: 'New person',
    content: fields.content.cloneNode(true),
  });

  output.value = answer.canceled ? 'Canceled' : answer.data.string('name', '');
});
```

```tsx example
import { useState } from 'react';

import { Button, EmailField, FormLayout, TextField, useDialogs } from 'picoui/react';

function PersonFields() {
  return (
    <FormLayout>
      <TextField name="name" label="Name" required />
      <EmailField name="email" label="Email" />
    </FormLayout>
  );
}

function Example() {
  const dialogs = useDialogs();
  const [result, setResult] = useState('–');

  const create = async () => {
    const answer = await dialogs.form({
      title: 'New person',
      content: <PersonFields />,
    });

    setResult(answer.canceled ? 'Canceled' : answer.data.string('name', ''));
  };

  return (
    <>
      <Button onClick={create}>New person</Button>
      <p>
        Result: <output>{result}</output>
      </p>
    </>
  );
}
```

```vue example person-fields.vue
<script setup lang="ts">
import { EmailField, FormLayout, TextField } from 'picoui/vue';
</script>

<template>
  <FormLayout>
    <TextField name="name" label="Name" required />
    <EmailField name="email" label="Email" />
  </FormLayout>
</template>
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, useDialogs } from 'picoui/vue';

import PersonFields from './person-fields.vue';

const dialogs = useDialogs();
const result = ref('–');

async function create() {
  const answer = await dialogs.form({
    title: 'New person',
    content: PersonFields,
  });

  result.value = answer.canceled ? 'Canceled' : answer.data.string('name', '');
}
</script>

<template>
  <Button @click="create">New person</Button>
  <p>Result: <output>{{ result }}</output></p>
</template>
```

## Form: unsaved changes

With `confirmDiscard` the dialog asks before what the user typed is lost: Cancel, Escape and the close button ask
"Discard your changes?" first. Without changes it closes at once, also when something was typed and taken back.

```html example
<ui-button>New person</ui-button>
<p>Result: <output>–</output></p>
<template>
  <ui-form-layout>
    <ui-text-field name="name" label="Name" required></ui-text-field>
    <ui-email-field name="email" label="Email"></ui-email-field>
  </ui-form-layout>
</template>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/button';
import 'picoui/email-field';
import 'picoui/form-layout';
import 'picoui/text-field';

const dialogs = new DialogsController();
const output = document.querySelector('output')!;
const fields = document.querySelector('template')!;

document.querySelector('ui-button')!.addEventListener('click', async () => {
  const answer = await dialogs.form({
    title: 'New person',
    content: fields.content.cloneNode(true),
    confirmDiscard: true,
  });

  output.value = answer.canceled ? 'Canceled' : answer.data.string('name', '');
});
```

```tsx example
import { useState } from 'react';

import { Button, EmailField, FormLayout, TextField, useDialogs } from 'picoui/react';

function PersonFields() {
  return (
    <FormLayout>
      <TextField name="name" label="Name" required />
      <EmailField name="email" label="Email" />
    </FormLayout>
  );
}

function Example() {
  const dialogs = useDialogs();
  const [result, setResult] = useState('–');

  const create = async () => {
    const answer = await dialogs.form({
      title: 'New person',
      content: <PersonFields />,
      confirmDiscard: true,
    });

    setResult(answer.canceled ? 'Canceled' : answer.data.string('name', ''));
  };

  return (
    <>
      <Button onClick={create}>New person</Button>
      <p>
        Result: <output>{result}</output>
      </p>
    </>
  );
}
```

```vue example person-fields.vue
<script setup lang="ts">
import { EmailField, FormLayout, TextField } from 'picoui/vue';
</script>

<template>
  <FormLayout>
    <TextField name="name" label="Name" required />
    <EmailField name="email" label="Email" />
  </FormLayout>
</template>
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, useDialogs } from 'picoui/vue';

import PersonFields from './person-fields.vue';

const dialogs = useDialogs();
const result = ref('–');

async function create() {
  const answer = await dialogs.form({
    title: 'New person',
    content: PersonFields,
    confirmDiscard: true,
  });

  result.value = answer.canceled ? 'Canceled' : answer.data.string('name', '');
}
</script>

<template>
  <Button @click="create">New person</Button>
  <p>Result: <output>{{ result }}</output></p>
</template>
```

## Saving

With `process` the dialog does its work before it closes: it stays open, its button spinning, until the person is
saved. What `process` returns is the answer's `result`, here the new person's number. When it fails, the dialog keeps
what was typed and shows `errorText`: a text, or a function of the error; without it a general text. The name "taken"
fails here. A Cancel while it saves stops the save (`signal`), and the dialog closes once that is answered.

```html example
<ui-button>New person</ui-button>
<p>Result: <output>–</output></p>
<template>
  <ui-form-layout>
    <ui-text-field name="name" label="Name" required></ui-text-field>
    <ui-email-field name="email" label="Email"></ui-email-field>
  </ui-form-layout>
</template>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/button';
import 'picoui/email-field';
import 'picoui/form-layout';
import 'picoui/text-field';

import { createPerson } from './server.js';

const dialogs = new DialogsController();
const output = document.querySelector('output')!;
const fields = document.querySelector('template')!;

document.querySelector('ui-button')!.addEventListener('click', async () => {
  const answer = await dialogs.form({
    title: 'New person',
    content: fields.content.cloneNode(true),
    buttons: { confirm: 'Save' },
    process: ({ data, signal }) => createPerson(data.string('name', ''), signal),
    errorText: (error) => (error instanceof Error ? error.message : String(error)),
  });

  output.value = answer.canceled ? 'Canceled' : `Saved as person ${answer.result}`;
});
```

```tsx example
import { useState } from 'react';

import { Button, EmailField, FormLayout, TextField, useDialogs } from 'picoui/react';

import { createPerson } from './server.js';

function PersonFields() {
  return (
    <FormLayout>
      <TextField name="name" label="Name" required />
      <EmailField name="email" label="Email" />
    </FormLayout>
  );
}

function Example() {
  const dialogs = useDialogs();
  const [result, setResult] = useState('–');

  const create = async () => {
    const answer = await dialogs.form({
      title: 'New person',
      content: <PersonFields />,
      buttons: { confirm: 'Save' },
      process: ({ data, signal }) => createPerson(data.string('name', ''), signal),
      errorText: (error) => (error instanceof Error ? error.message : String(error)),
    });

    setResult(answer.canceled ? 'Canceled' : `Saved as person ${answer.result}`);
  };

  return (
    <>
      <Button onClick={create}>New person</Button>
      <p>
        Result: <output>{result}</output>
      </p>
    </>
  );
}
```

```vue example person-fields.vue
<script setup lang="ts">
import { EmailField, FormLayout, TextField } from 'picoui/vue';
</script>

<template>
  <FormLayout>
    <TextField name="name" label="Name" required />
    <EmailField name="email" label="Email" />
  </FormLayout>
</template>
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, useDialogs } from 'picoui/vue';

import PersonFields from './person-fields.vue';
import { createPerson } from './server.js';

const dialogs = useDialogs();
const result = ref('–');

async function create() {
  const answer = await dialogs.form({
    title: 'New person',
    content: PersonFields,
    buttons: { confirm: 'Save' },
    process: ({ data, signal }) => createPerson(data.string('name', ''), signal),
    errorText: (error) => (error instanceof Error ? error.message : String(error)),
  });

  result.value = answer.canceled ? 'Canceled' : `Saved as person ${answer.result}`;
}
</script>

<template>
  <Button @click="create">New person</Button>
  <p>Result: <output>{{ result }}</output></p>
</template>
```

## Attempts

`formAttempts` is the long form of `process`: a loop over the dialog, in which each submit is an `attempt`, accepted or
rejected with a message. With `guardClose` the loop also gets the requests to close, and may ask first. The name "taken"
is refused here.

```html example
<ui-button>New person</ui-button>
<p>Result: <output>–</output></p>
<template>
  <ui-form-layout>
    <ui-text-field name="name" label="Name" required></ui-text-field>
    <ui-email-field name="email" label="Email"></ui-email-field>
  </ui-form-layout>
</template>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/button';
import 'picoui/email-field';
import 'picoui/form-layout';
import 'picoui/text-field';

import { savePerson } from './server.js';

const dialogs = new DialogsController();
const output = document.querySelector('output')!;
const fields = document.querySelector('template')!;

document.querySelector('ui-button')!.addEventListener('click', async () => {
  const dialog = dialogs.formAttempts({
    title: 'New person',
    content: fields.content.cloneNode(true),
    buttons: { confirm: 'Save' },
    guardClose: true,
  });

  for await (const attempt of dialog) {
    if (attempt.kind === 'close') {
      const discard = await attempt.askDiscard();

      discard ? attempt.accept() : attempt.reject();
      continue;
    }

    const error = await savePerson(attempt.data.string('name', ''));

    if (error === null) {
      attempt.accept();
    } else {
      attempt.reject(error);
    }
  }

  const answer = await dialog;

  output.value = answer.canceled ? 'Canceled' : 'Saved';
});
```

```tsx example
import { useState } from 'react';

import { Button, EmailField, FormLayout, TextField, useDialogs } from 'picoui/react';

import { savePerson } from './server.js';

function PersonFields() {
  return (
    <FormLayout>
      <TextField name="name" label="Name" required />
      <EmailField name="email" label="Email" />
    </FormLayout>
  );
}

function Example() {
  const dialogs = useDialogs();
  const [result, setResult] = useState('–');

  const create = async () => {
    const dialog = dialogs.formAttempts({
      title: 'New person',
      content: <PersonFields />,
      buttons: { confirm: 'Save' },
      guardClose: true,
    });

    for await (const attempt of dialog) {
      if (attempt.kind === 'close') {
        const discard = await attempt.askDiscard();

        discard ? attempt.accept() : attempt.reject();
        continue;
      }

      const error = await savePerson(attempt.data.string('name', ''));

      if (error === null) {
        attempt.accept();
      } else {
        attempt.reject(error);
      }
    }

    const answer = await dialog;

    setResult(answer.canceled ? 'Canceled' : 'Saved');
  };

  return (
    <>
      <Button onClick={create}>New person</Button>
      <p>
        Result: <output>{result}</output>
      </p>
    </>
  );
}
```

```vue example person-fields.vue
<script setup lang="ts">
import { EmailField, FormLayout, TextField } from 'picoui/vue';
</script>

<template>
  <FormLayout>
    <TextField name="name" label="Name" required />
    <EmailField name="email" label="Email" />
  </FormLayout>
</template>
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, useDialogs } from 'picoui/vue';

import PersonFields from './person-fields.vue';
import { savePerson } from './server.js';

const dialogs = useDialogs();
const result = ref('–');

async function create() {
  const dialog = dialogs.formAttempts({
    title: 'New person',
    content: PersonFields,
    buttons: { confirm: 'Save' },
    guardClose: true,
  });

  for await (const attempt of dialog) {
    if (attempt.kind === 'close') {
      const discard = await attempt.askDiscard();

      discard ? attempt.accept() : attempt.reject();
      continue;
    }

    const error = await savePerson(attempt.data.string('name', ''));

    if (error === null) {
      attempt.accept();
    } else {
      attempt.reject(error);
    }
  }

  const answer = await dialog;

  result.value = answer.canceled ? 'Canceled' : 'Saved';
}
</script>

<template>
  <Button @click="create">New person</Button>
  <p>Result: <output>{{ result }}</output></p>
</template>
```

## Create another

With `createAnother` the user can enter several in a row: while its checkbox is checked, a saved form is emptied and
stays open.

```html example
<ui-button>New people</ui-button>
<p>Result: <output>–</output></p>
<template>
  <ui-form-layout>
    <ui-text-field name="name" label="Name" required></ui-text-field>
    <ui-email-field name="email" label="Email"></ui-email-field>
  </ui-form-layout>
</template>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/button';
import 'picoui/email-field';
import 'picoui/form-layout';
import 'picoui/text-field';

const dialogs = new DialogsController();
const output = document.querySelector('output')!;
const fields = document.querySelector('template')!;

document.querySelector('ui-button')!.addEventListener('click', async () => {
  const names: string[] = [];

  await dialogs.form({
    title: 'New person',
    content: fields.content.cloneNode(true),
    createAnother: true,
    process: ({ data }) => {
      names.push(data.string('name', ''));
    },
  });

  output.value = names.join(', ') || 'None';
});
```

```tsx example
import { useState } from 'react';

import { Button, EmailField, FormLayout, TextField, useDialogs } from 'picoui/react';

function PersonFields() {
  return (
    <FormLayout>
      <TextField name="name" label="Name" required />
      <EmailField name="email" label="Email" />
    </FormLayout>
  );
}

function Example() {
  const dialogs = useDialogs();
  const [result, setResult] = useState('–');

  const create = async () => {
    const names: string[] = [];

    await dialogs.form({
      title: 'New person',
      content: <PersonFields />,
      createAnother: true,
      process: ({ data }) => {
        names.push(data.string('name', ''));
      },
    });

    setResult(names.join(', ') || 'None');
  };

  return (
    <>
      <Button onClick={create}>New people</Button>
      <p>
        Result: <output>{result}</output>
      </p>
    </>
  );
}
```

```vue example person-fields.vue
<script setup lang="ts">
import { EmailField, FormLayout, TextField } from 'picoui/vue';
</script>

<template>
  <FormLayout>
    <TextField name="name" label="Name" required />
    <EmailField name="email" label="Email" />
  </FormLayout>
</template>
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, useDialogs } from 'picoui/vue';

import PersonFields from './person-fields.vue';

const dialogs = useDialogs();
const result = ref('–');

async function create() {
  const names: string[] = [];

  await dialogs.form({
    title: 'New person',
    content: PersonFields,
    createAnother: true,
    process: ({ data }) => {
      names.push(data.string('name', ''));
    },
  });

  result.value = names.join(', ') || 'None';
}
</script>

<template>
  <Button @click="create">New people</Button>
  <p>Result: <output>{{ result }}</output></p>
</template>
```

## Drawer

With the `surface` `drawer`, a dialog slides in from the side: more room for a longer form, beside the page.

```html example
<ui-button>Edit person</ui-button>
<p>Result: <output>–</output></p>
<template>
  <ui-form-layout>
    <ui-text-field name="name" label="Name" required></ui-text-field>
    <ui-email-field name="email" label="Email"></ui-email-field>
  </ui-form-layout>
</template>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/button';
import 'picoui/email-field';
import 'picoui/form-layout';
import 'picoui/text-field';

const dialogs = new DialogsController();
const output = document.querySelector('output')!;
const fields = document.querySelector('template')!;

document.querySelector('ui-button')!.addEventListener('click', async () => {
  const answer = await dialogs.form({
    title: 'Edit person',
    content: fields.content.cloneNode(true),
    surface: 'drawer',
  });

  output.value = answer.canceled ? 'Canceled' : answer.data.string('name', '');
});
```

```tsx example
import { useState } from 'react';

import { Button, EmailField, FormLayout, TextField, useDialogs } from 'picoui/react';

function PersonFields() {
  return (
    <FormLayout>
      <TextField name="name" label="Name" required />
      <EmailField name="email" label="Email" />
    </FormLayout>
  );
}

function Example() {
  const dialogs = useDialogs();
  const [result, setResult] = useState('–');

  const edit = async () => {
    const answer = await dialogs.form({
      title: 'Edit person',
      content: <PersonFields />,
      surface: 'drawer',
    });

    setResult(answer.canceled ? 'Canceled' : answer.data.string('name', ''));
  };

  return (
    <>
      <Button onClick={edit}>Edit person</Button>
      <p>
        Result: <output>{result}</output>
      </p>
    </>
  );
}
```

```vue example person-fields.vue
<script setup lang="ts">
import { EmailField, FormLayout, TextField } from 'picoui/vue';
</script>

<template>
  <FormLayout>
    <TextField name="name" label="Name" required />
    <EmailField name="email" label="Email" />
  </FormLayout>
</template>
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, useDialogs } from 'picoui/vue';

import PersonFields from './person-fields.vue';

const dialogs = useDialogs();
const result = ref('–');

async function edit() {
  const answer = await dialogs.form({
    title: 'Edit person',
    content: PersonFields,
    surface: 'drawer',
  });

  result.value = answer.canceled ? 'Canceled' : answer.data.string('name', '');
}
</script>

<template>
  <Button @click="edit">Edit person</Button>
  <p>Result: <output>{{ result }}</output></p>
</template>
```

## Header actions

`headerActions` are the app's own controls at the end of the header, before the close button: small secondary actions
of the content, here one that checks again.

```html example
<ui-button>Show status</ui-button>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/button';

const dialogs = new DialogsController();
const checked = () => `All systems are running. Checked at ${new Date().toLocaleTimeString('en-US')}.`;

document.querySelector('ui-button')!.addEventListener('click', () => {
  const refresh = document.createElement('ui-button');

  refresh.variant = 'subtle';
  refresh.size = 'small';
  refresh.type = 'button';
  refresh.textContent = 'Check again';

  const status = dialogs.info({
    title: 'Status',
    headerActions: refresh,
    content: checked(),
  });

  refresh.addEventListener('click', () =>
    status.update({
      content: checked(),
    }));
});
```

```tsx example
import { Button, useDialogs } from 'picoui/react';

const checked = () => `All systems are running. Checked at ${new Date().toLocaleTimeString('en-US')}.`;

function Example() {
  const dialogs = useDialogs();

  const show = () => {
    const status = dialogs.info({
      title: 'Status',
      headerActions: (
        <Button
          variant="subtle"
          size="small"
          type="button"
          onClick={() => status.update({ content: checked() })}
        >
          Check again
        </Button>
      ),
      content: checked(),
    });
  };

  return <Button onClick={show}>Show status</Button>;
}
```

```vue example
<script setup lang="ts">
import { h } from 'vue';

import { Button, useDialogs } from 'picoui/vue';

const dialogs = useDialogs();
const checked = () => `All systems are running. Checked at ${new Date().toLocaleTimeString('en-US')}.`;

function show() {
  const status = dialogs.info({
    title: 'Status',
    headerActions: h(
      Button,
      {
        variant: 'subtle',
        size: 'small',
        type: 'button',
        onClick: () => status.update({ content: checked() }),
      },
      () => 'Check again',
    ),
    content: checked(),
  });
}
</script>

<template>
  <Button @click="show">Show status</Button>
</template>
```

## Form component

A component with its own state and its own validation goes into a `DialogForm`: the dialog calls its `confirm` and stays
open until that is `ok`. With `dirty`, closing asks first.

```tsx example only
import { useState } from 'react';

import type { DialogFormResult } from 'picoui/react';
import { Button, DialogForm, TextField, useDialogs } from 'picoui/react';

import { savePerson } from './server.js';

function PersonForm() {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const confirm = async (): Promise<DialogFormResult> => {
    if (name.trim().length < 3) {
      setError('At least three characters, please.');

      return { ok: false };
    }

    const failure = await savePerson(name);

    return failure === null ? { ok: true } : { ok: false, error: failure };
  };

  return (
    <DialogForm confirm={confirm} dirty={() => name !== ''}>
      <TextField
        label="Name"
        value={name}
        error={error}
        onChange={(value) => {
          setName(value);
          setError('');
        }}
      />
    </DialogForm>
  );
}

function Example() {
  const dialogs = useDialogs();
  const [result, setResult] = useState('–');

  const create = async () => {
    const answer = await dialogs.form({
      title: 'New person',
      content: <PersonForm />,
    });

    setResult(answer.canceled ? 'Canceled' : 'Saved');
  };

  return (
    <>
      <Button onClick={create}>New person</Button>
      <p>
        Result: <output>{result}</output>
      </p>
    </>
  );
}
```

```vue example person-form.vue
<script setup lang="ts">
import { ref, watch } from 'vue';

import type { DialogFormResult } from 'picoui/vue';
import { DialogForm, TextField } from 'picoui/vue';

import { savePerson } from './server.js';

const name = ref('');
const error = ref('');

// The error is about the name as it was.
watch(name, () => (error.value = ''));

async function confirm(): Promise<DialogFormResult> {
  if (name.value.trim().length < 3) {
    error.value = 'At least three characters, please.';

    return { ok: false };
  }

  const failure = await savePerson(name.value);

  return failure === null ? { ok: true } : { ok: false, error: failure };
}
</script>

<template>
  <DialogForm :confirm="confirm" :dirty="() => name !== ''">
    <TextField v-model="name" label="Name" :error="error" />
  </DialogForm>
</template>
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, useDialogs } from 'picoui/vue';

import PersonForm from './person-form.vue';

const dialogs = useDialogs();
const result = ref('–');

async function create() {
  const answer = await dialogs.form({
    title: 'New person',
    content: PersonForm,
  });

  result.value = answer.canceled ? 'Canceled' : 'Saved';
}
</script>

<template>
  <Button @click="create">New person</Button>
  <p>Result: <output>{{ result }}</output></p>
</template>
```

## Progress

Shows how far some work is, from 0 to 1, and a `status`. It closes at the end of the block (`using`). A `cancelable` one can
be stopped by the user: its `signal` is aborted then.

```html example
<ui-button>Upload</ui-button>
<p>Result: <output>–</output></p>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/button';

import { uploadPart } from './server.js';

const dialogs = new DialogsController();
const output = document.querySelector('output')!;

document.querySelector('ui-button')!.addEventListener('click', async () => {
  using progress = dialogs.progress({
    title: 'Uploading',
    value: 0,
    cancelable: true,
  });

  for (let part = 1; part <= 10 && !progress.signal.aborted; part++) {
    await uploadPart();
    progress.update({ value: part / 10, status: `${part} of 10 parts` });
  }

  output.value = progress.signal.aborted ? 'Canceled' : 'Uploaded';
});
```

```tsx example
import { useState } from 'react';

import { Button, useDialogs } from 'picoui/react';

import { uploadPart } from './server.js';

function Example() {
  const dialogs = useDialogs();
  const [result, setResult] = useState('–');

  const upload = async () => {
    using progress = dialogs.progress({
      title: 'Uploading',
      value: 0,
      cancelable: true,
    });

    for (let part = 1; part <= 10 && !progress.signal.aborted; part++) {
      await uploadPart();
      progress.update({ value: part / 10, status: `${part} of 10 parts` });
    }

    setResult(progress.signal.aborted ? 'Canceled' : 'Uploaded');
  };

  return (
    <>
      <Button onClick={upload}>Upload</Button>
      <p>
        Result: <output>{result}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, useDialogs } from 'picoui/vue';

import { uploadPart } from './server.js';

const dialogs = useDialogs();
const result = ref('–');

async function upload() {
  using progress = dialogs.progress({
    title: 'Uploading',
    value: 0,
    cancelable: true,
  });

  for (let part = 1; part <= 10 && !progress.signal.aborted; part++) {
    await uploadPart();
    progress.update({ value: part / 10, status: `${part} of 10 parts` });
  }

  result.value = progress.signal.aborted ? 'Canceled' : 'Uploaded';
}
</script>

<template>
  <Button @click="upload">Upload</Button>
  <p>Result: <output>{{ result }}</output></p>
</template>
```

## Scope

Several dialogs with work between them, as one: the page stays blocked from the first to the last, and a spinner shows while
the work takes long.

```html example
<ui-button>Import</ui-button>
<p>Result: <output>–</output></p>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/button';

import { importRows } from './server.js';

const dialogs = new DialogsController();
const output = document.querySelector('output')!;

document.querySelector('ui-button')!.addEventListener('click', async () => {
  using scope = dialogs.scope();

  const answer = await scope.confirm({
    content: 'Start the import?',
    buttons: { confirm: 'Import' },
  });

  if (answer.canceled) {
    output.value = 'Canceled';

    return;
  }

  const count = await importRows();

  await scope.success({ content: `${count} rows were imported.` });
  output.value = `${count} rows`;
});
```

```tsx example
import { useState } from 'react';

import { Button, useDialogs } from 'picoui/react';

import { importRows } from './server.js';

function Example() {
  const dialogs = useDialogs();
  const [result, setResult] = useState('–');

  const start = async () => {
    using scope = dialogs.scope();

    const answer = await scope.confirm({
      content: 'Start the import?',
      buttons: { confirm: 'Import' },
    });

    if (answer.canceled) {
      setResult('Canceled');

      return;
    }

    const count = await importRows();

    await scope.success({ content: `${count} rows were imported.` });
    setResult(`${count} rows`);
  };

  return (
    <>
      <Button onClick={start}>Import</Button>
      <p>
        Result: <output>{result}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, useDialogs } from 'picoui/vue';

import { importRows } from './server.js';

const dialogs = useDialogs();
const result = ref('–');

async function start() {
  using scope = dialogs.scope();

  const answer = await scope.confirm({
    content: 'Start the import?',
    buttons: { confirm: 'Import' },
  });

  if (answer.canceled) {
    result.value = 'Canceled';
    return;
  }

  const count = await importRows();

  await scope.success({ content: `${count} rows were imported.` });
  result.value = `${count} rows`;
}
</script>

<template>
  <Button @click="start">Import</Button>
  <p>Result: <output>{{ result }}</output></p>
</template>
```

## In another language

The titles and the buttons are in the language of the app root they open in: the one the controller's host is in,
else the page's (React, Vue: the nearest `AppRoot`). `germanI18n` is the app's `I18nAdapter`, here with the messages
of `picoui/locales/de.json`.

```html example
<ui-app-root>
  <ui-button data-confirm>Senden</ui-button>
  <ui-button data-error>Fehler</ui-button>
</ui-app-root>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/app-root';
import 'picoui/button';

import { germanI18n } from '../../i18n.js';

const root = document.querySelector('ui-app-root')!;
const dialogs = new DialogsController(root);

root.i18n = germanI18n;

document.querySelector('[data-confirm]')!.addEventListener('click', () => {
  void dialogs.confirm({ content: 'Die Einladung jetzt senden?' });
});

document.querySelector('[data-error]')!.addEventListener('click', () => {
  void dialogs.error({
    content: 'Der Server ist nicht erreichbar.',
    details: 'GET /api/report 503',
  });
});
```

```tsx example
import { AppRoot, Button, useDialogs } from 'picoui/react';

import { germanI18n } from '../../i18n.js';

function GermanButtons() {
  const dialogs = useDialogs();

  return (
    <>
      <Button onClick={() => dialogs.confirm({ content: 'Die Einladung jetzt senden?' })}>Senden</Button>{' '}
      <Button
        onClick={() =>
          dialogs.error({
            content: 'Der Server ist nicht erreichbar.',
            details: 'GET /api/report 503',
          })}
      >
        Fehler
      </Button>
    </>
  );
}

function Example() {
  return (
    <AppRoot i18n={germanI18n}>
      <GermanButtons />
    </AppRoot>
  );
}
```

```vue example german-buttons.vue
<script setup lang="ts">
import { Button, useDialogs } from 'picoui/vue';

const dialogs = useDialogs();
</script>

<template>
  <div class="app-buttons">
    <Button @click="dialogs.confirm({ content: 'Die Einladung jetzt senden?' })">Senden</Button>
    <Button
      @click="dialogs.error({ content: 'Der Server ist nicht erreichbar.', details: 'GET /api/report 503' })"
    >
      Fehler
    </Button>
  </div>
</template>
```

```vue example
<script setup lang="ts">
import { AppRoot } from 'picoui/vue';

import { germanI18n } from '../../i18n.js';
import GermanButtons from './german-buttons.vue';
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <GermanButtons />
  </AppRoot>
</template>
```
