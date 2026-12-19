# File upload

A place to drop files, with the list of them and their progress. The sending is the app's: a function per file. In a form
it is a field, whose values are what the server answered.

## Upload

`upload` sends one `file`: it reports its progress from 0 to 1 and stops with the `signal`. What its promise resolves to
is the file's `result`, a rejected one marks the file as failed. `multiple` allows more than one.

```html example
<ui-file-upload label="Attachments" multiple></ui-file-upload>
<p>Uploaded: <output>0</output></p>
```

```ts example
import 'picoui/file-upload';

import { sendFile } from './server.js';

const files = document.querySelector('ui-file-upload')!;
const output = document.querySelector('output')!;

files.upload = ({ file, signal, onProgress }) => sendFile(file, signal, onProgress);

files.addEventListener('change', () => {
  output.value = String(files.items.filter((item) => item.status === 'done').length);
});
```

```tsx example
import { useState } from 'react';

import { FileUpload } from 'picoui/react';

import { sendFile } from './server.js';

function Example() {
  const [uploaded, setUploaded] = useState(0);

  return (
    <>
      <FileUpload
        label="Attachments"
        multiple
        upload={({ file, signal, onProgress }) => sendFile(file, signal, onProgress)}
        onChange={(items) => setUploaded(items.filter((item) => item.status === 'done').length)}
      />
      <p>
        Uploaded: <output>{uploaded}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { FileItem, UploadParams } from 'picoui/vue';
import { FileUpload } from 'picoui/vue';

import { sendFile } from './server.js';

const uploaded = ref(0);

const upload = ({ file, signal, onProgress }: UploadParams) => sendFile(file, signal, onProgress);

function count(items: readonly FileItem[]) {
  uploaded.value = items.filter((item) => item.status === 'done').length;
}
</script>

<template>
  <FileUpload label="Attachments" multiple :upload="upload" @change="count" />
  <p>Uploaded: <output>{{ uploaded }}</output></p>
</template>
```

## In a form

The form gets the `result` of each uploaded file under the `name`. While a file is on its way or failed, the form cannot
be submitted; `required` asks for at least one.

```html example
<form class="app-form">
  <ui-file-upload name="attachments" label="Attachments" multiple required></ui-file-upload>
  <div><ui-button variant="primary">Submit</ui-button></div>
</form>
<p>Submitted: <output>nothing yet</output></p>
```

```ts example
import 'picoui/button';
import 'picoui/file-upload';

import { sendFile } from './server.js';

const form = document.querySelector('form')!;
const output = document.querySelector('output')!;

document.querySelector('ui-file-upload')!.upload = ({ file, signal, onProgress }) => sendFile(file, signal, onProgress);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  output.value = new FormData(form).getAll('attachments').join(', ');
});
```

```tsx example
import type { FormEvent } from 'react';
import { useState } from 'react';

import { Button, FileUpload } from 'picoui/react';

import { sendFile } from './server.js';

function Example() {
  const [submitted, setSubmitted] = useState('nothing yet');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(new FormData(event.currentTarget).getAll('attachments').join(', '));
  };

  return (
    <>
      <form className="app-form" onSubmit={submit}>
        <FileUpload
          name="attachments"
          label="Attachments"
          multiple
          required
          upload={({ file, signal, onProgress }) => sendFile(file, signal, onProgress)}
        />
        <div>
          <Button variant="primary">Submit</Button>
        </div>
      </form>
      <p>
        Submitted: <output>{submitted}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { UploadParams } from 'picoui/vue';
import { Button, FileUpload } from 'picoui/vue';

import { sendFile } from './server.js';

const submitted = ref('nothing yet');

const upload = ({ file, signal, onProgress }: UploadParams) => sendFile(file, signal, onProgress);

function submit(event: Event) {
  submitted.value = new FormData(event.target as HTMLFormElement).getAll('attachments').join(', ');
}
</script>

<template>
  <form class="app-form" @submit.prevent="submit">
    <FileUpload name="attachments" label="Attachments" multiple required :upload="upload" />
    <div class="app-buttons">
      <Button variant="primary">Submit</Button>
    </div>
  </form>
  <p>Submitted: <output>{{ submitted }}</output></p>
</template>
```

## Limits

`accept` names the types, as for a file input, `max-files` and `max-file-size` (in bytes) the limits. A file beyond them
is in the list as rejected, with the reason, and is not sent.

```html example
<ui-file-upload
  label="Photos"
  multiple
  accept="image/*"
  max-files="3"
  max-file-size="1000000"
></ui-file-upload>
```

```ts example
import 'picoui/file-upload';

import { sendFile } from './server.js';

document.querySelector('ui-file-upload')!.upload = ({ file, signal, onProgress }) => sendFile(file, signal, onProgress);
```

```tsx example
import { FileUpload } from 'picoui/react';

import { sendFile } from './server.js';

function Example() {
  return (
    <FileUpload
      label="Photos"
      multiple
      accept="image/*"
      maxFiles={3}
      maxFileSize={1_000_000}
      upload={({ file, signal, onProgress }) => sendFile(file, signal, onProgress)}
    />
  );
}
```

```vue example
<script setup lang="ts">
import type { UploadParams } from 'picoui/vue';
import { FileUpload } from 'picoui/vue';

import { sendFile } from './server.js';

const upload = ({ file, signal, onProgress }: UploadParams) => sendFile(file, signal, onProgress);
</script>

<template>
  <FileUpload
    label="Photos"
    multiple
    accept="image/*"
    :max-files="3"
    :max-file-size="1_000_000"
    :upload="upload"
  />
</template>
```

## Previews

With `previews`, an image has a thumbnail, which opens it large.

```html example
<ui-file-upload label="Photos" multiple accept="image/*" previews></ui-file-upload>
```

```ts example
import 'picoui/file-upload';

import { sendFile } from './server.js';

document.querySelector('ui-file-upload')!.upload = ({ file, signal, onProgress }) => sendFile(file, signal, onProgress);
```

```tsx example
import { FileUpload } from 'picoui/react';

import { sendFile } from './server.js';

function Example() {
  return (
    <FileUpload
      label="Photos"
      multiple
      accept="image/*"
      previews
      upload={({ file, signal, onProgress }) => sendFile(file, signal, onProgress)}
    />
  );
}
```

```vue example
<script setup lang="ts">
import type { UploadParams } from 'picoui/vue';
import { FileUpload } from 'picoui/vue';

import { sendFile } from './server.js';

const upload = ({ file, signal, onProgress }: UploadParams) => sendFile(file, signal, onProgress);
</script>

<template>
  <FileUpload label="Photos" multiple accept="image/*" previews :upload="upload" />
</template>
```

## Manual start

With `manual-upload` the files wait until the user starts them.

```html example
<ui-file-upload label="Attachments" multiple manual-upload></ui-file-upload>
```

```ts example
import 'picoui/file-upload';

import { sendFile } from './server.js';

document.querySelector('ui-file-upload')!.upload = ({ file, signal, onProgress }) => sendFile(file, signal, onProgress);
```

```tsx example
import { FileUpload } from 'picoui/react';

import { sendFile } from './server.js';

function Example() {
  return (
    <FileUpload
      label="Attachments"
      multiple
      manualUpload
      upload={({ file, signal, onProgress }) => sendFile(file, signal, onProgress)}
    />
  );
}
```

```vue example
<script setup lang="ts">
import type { UploadParams } from 'picoui/vue';
import { FileUpload } from 'picoui/vue';

import { sendFile } from './server.js';

const upload = ({ file, signal, onProgress }: UploadParams) => sendFile(file, signal, onProgress);
</script>

<template>
  <FileUpload label="Attachments" multiple manual-upload :upload="upload" />
</template>
```

## Errors

A failed file says why and can be tried again. The `error` is the app's own, shown below the list. Here every upload
fails.

```html example
<ui-file-upload label="Attachments" multiple error="The storage is almost full."></ui-file-upload>
```

```ts example
import 'picoui/file-upload';

document.querySelector('ui-file-upload')!.upload = async () => {
  throw new Error('The server did not answer');
};
```

```tsx example
import { FileUpload } from 'picoui/react';

const upload = async () => {
  throw new Error('The server did not answer');
};

function Example() {
  return <FileUpload label="Attachments" multiple error="The storage is almost full." upload={upload} />;
}
```

```vue example
<script setup lang="ts">
import { FileUpload } from 'picoui/vue';

async function upload() {
  throw new Error('The server did not answer');
}
</script>

<template>
  <FileUpload label="Attachments" multiple error="The storage is almost full." :upload="upload" />
</template>
```

## Layout

The dropzone is below the list, or above it (`dropzone-position="top"`). The `density` is the height of the rows. With
`remove-done`, an uploaded file leaves the list after a moment, e.g. because the app shows it elsewhere.

```html example
<ui-file-upload
  label="Attachments"
  multiple
  dropzone-position="top"
  density="compact"
  remove-done
></ui-file-upload>
```

```ts example
import 'picoui/file-upload';

import { sendFile } from './server.js';

document.querySelector('ui-file-upload')!.upload = ({ file, signal, onProgress }) => sendFile(file, signal, onProgress);
```

```tsx example
import { FileUpload } from 'picoui/react';

import { sendFile } from './server.js';

function Example() {
  return (
    <FileUpload
      label="Attachments"
      multiple
      dropzonePosition="top"
      density="compact"
      removeDone
      upload={({ file, signal, onProgress }) => sendFile(file, signal, onProgress)}
    />
  );
}
```

```vue example
<script setup lang="ts">
import type { UploadParams } from 'picoui/vue';
import { FileUpload } from 'picoui/vue';

import { sendFile } from './server.js';

const upload = ({ file, signal, onProgress }: UploadParams) => sendFile(file, signal, onProgress);
</script>

<template>
  <FileUpload
    label="Attachments"
    multiple
    dropzone-position="top"
    density="compact"
    remove-done
    :upload="upload"
  />
</template>
```

## Own texts and look

The slots `prompt`, `icon` and `limits` replace the parts of the dropzone. The look and the language are those of the
app root, as for every field: here an app root with a theme of its own (`createUiTheme({ … })` of `picoui/themes`).

```html example
<ui-app-root>
  <ui-file-upload label="Invoices" multiple>
    <span slot="prompt">Drop your invoices here or</span>
  </ui-file-upload>
</ui-app-root>
```

```ts example
import 'picoui/app-root';
import 'picoui/file-upload';

import { createUiTheme } from 'picoui/themes';

import { sendFile } from './server.js';

document.querySelector('ui-app-root')!.theme = createUiTheme({
  accentColor: 'light-dark(#0ca678, #20c997)',
  buttonBorderRadius: '2px',
  popupBorderRadius: '2px',
});

document.querySelector('ui-file-upload')!.upload = ({ file, signal, onProgress }) => sendFile(file, signal, onProgress);
```

```tsx example
import { AppRoot, FileUpload } from 'picoui/react';
import { createUiTheme } from 'picoui/themes';

import { sendFile } from './server.js';

const theme = createUiTheme({
  accentColor: 'light-dark(#0ca678, #20c997)',
  buttonBorderRadius: '2px',
  popupBorderRadius: '2px',
});

function Example() {
  return (
    <AppRoot theme={theme}>
      <FileUpload
        label="Invoices"
        multiple
        prompt="Drop your invoices here or"
        upload={({ file, signal, onProgress }) => sendFile(file, signal, onProgress)}
      />
    </AppRoot>
  );
}
```

```vue example
<script setup lang="ts">
import type { UploadParams } from 'picoui/vue';
import { AppRoot, FileUpload } from 'picoui/vue';
import { createUiTheme } from 'picoui/themes';

import { sendFile } from './server.js';

const theme = createUiTheme({
  accentColor: 'light-dark(#0ca678, #20c997)',
  buttonBorderRadius: '2px',
  popupBorderRadius: '2px',
});

const upload = ({ file, signal, onProgress }: UploadParams) => sendFile(file, signal, onProgress);
</script>

<template>
  <AppRoot :theme="theme">
    <FileUpload label="Invoices" multiple :upload="upload">
      <template #prompt>Drop your invoices here or</template>
    </FileUpload>
  </AppRoot>
</template>
```

## In another language

The texts and the sizes of files are in the language of the app root. `germanI18n` is the app's `I18nAdapter`, here with
the messages of `picoui/locales/de.json`.

```html example
<ui-app-root>
  <ui-file-upload label="Anhänge" multiple accept=".pdf" max-files="3"></ui-file-upload>
</ui-app-root>
```

```ts example
import 'picoui/app-root';
import 'picoui/file-upload';

import { germanI18n } from '../i18n.js';
import { sendFile } from './server.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;

document.querySelector('ui-file-upload')!.upload = ({ file, signal, onProgress }) => sendFile(file, signal, onProgress);
```

```tsx example
import { AppRoot, FileUpload } from 'picoui/react';

import { germanI18n } from '../i18n.js';
import { sendFile } from './server.js';

<AppRoot i18n={germanI18n}>
  <FileUpload
    label="Anhänge"
    multiple
    accept=".pdf"
    maxFiles={3}
    upload={({ file, signal, onProgress }) => sendFile(file, signal, onProgress)}
  />
</AppRoot>;
```

```vue example
<script setup lang="ts">
import type { UploadParams } from 'picoui/vue';
import { AppRoot, FileUpload } from 'picoui/vue';

import { germanI18n } from '../i18n.js';
import { sendFile } from './server.js';

const upload = ({ file, signal, onProgress }: UploadParams) => sendFile(file, signal, onProgress);
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <FileUpload label="Anhänge" multiple accept=".pdf" :max-files="3" :upload="upload" />
  </AppRoot>
</template>
```
