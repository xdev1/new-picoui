# File upload

A place to drop files, with the list of them and their progress. The sending is the app's: a function per file. In a form
it is a field, whose values are what the server answered.

The app makes the element's class and registers it under a tag of its choice; for React, it makes the component.

```ts
import { createFileUploadClass } from '@local/picoui/file-upload';

customElements.define('app-file-upload', class extends createFileUploadClass() {});
```

## Upload

`upload` sends one `file`: it reports its progress from 0 to 1 and stops with the `signal`. What its promise resolves to
is the file's `result`, a rejected one marks the file as failed. `multiple` allows more than one.

```html example
<app-file-upload label="Attachments" multiple></app-file-upload>
<p>Uploaded: <output>0</output></p>
```

```ts example
import './app-file-upload.js';
import { sendFile } from './server.js';

const files = document.querySelector('app-file-upload')!;
const output = document.querySelector('output')!;

files.upload = ({ file, signal, onProgress }) => sendFile(file, signal, onProgress);

files.addEventListener('change', () => {
  output.value = String(files.items.filter((item) => item.status === 'done').length);
});
```

```tsx example
import { useState } from 'react';

import { createFileUploadComponent } from '@local/picoui/file-upload/react';

import { sendFile } from './server.js';

const FileUpload = createFileUploadComponent();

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

## In a form

The form gets the `result` of each uploaded file under the `name`. While a file is on its way or failed, the form cannot
be submitted; `required` asks for at least one.

```html example
<form class="app-form">
  <app-file-upload name="attachments" label="Attachments" multiple required></app-file-upload>
  <div><ui-button variant="primary">Submit</ui-button></div>
</form>
<p>Submitted: <output>nothing yet</output></p>
```

```ts example
import '@local/picoui/button';

import './app-file-upload.js';
import { sendFile } from './server.js';

const form = document.querySelector('form')!;
const output = document.querySelector('output')!;

document.querySelector('app-file-upload')!.upload = ({ file, signal, onProgress }) =>
  sendFile(file, signal, onProgress);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  output.value = new FormData(form).getAll('attachments').join(', ');
});
```

```tsx example
import type { FormEvent } from 'react';
import { useState } from 'react';

import { createFileUploadComponent } from '@local/picoui/file-upload/react';
import { Button } from '@local/picoui/react';

import { sendFile } from './server.js';

const FileUpload = createFileUploadComponent();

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

## Limits

`accept` names the types, as for a file input, `max-files` and `max-file-size` (in bytes) the limits. A file beyond them
is in the list as rejected, with the reason, and is not sent.

```html example
<app-file-upload
  label="Photos"
  multiple
  accept="image/*"
  max-files="3"
  max-file-size="1000000"
></app-file-upload>
```

```ts example
import './app-file-upload.js';
import { sendFile } from './server.js';

document.querySelector('app-file-upload')!.upload = ({ file, signal, onProgress }) =>
  sendFile(file, signal, onProgress);
```

```tsx example
import { createFileUploadComponent } from '@local/picoui/file-upload/react';

import { sendFile } from './server.js';

const FileUpload = createFileUploadComponent();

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

## Previews

With `previews`, an image has a thumbnail, which opens it large.

```html example
<app-file-upload label="Photos" multiple accept="image/*" previews></app-file-upload>
```

```ts example
import './app-file-upload.js';
import { sendFile } from './server.js';

document.querySelector('app-file-upload')!.upload = ({ file, signal, onProgress }) =>
  sendFile(file, signal, onProgress);
```

```tsx example
import { createFileUploadComponent } from '@local/picoui/file-upload/react';

import { sendFile } from './server.js';

const FileUpload = createFileUploadComponent();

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

## Manual start

With `manual-upload` the files wait until the user starts them.

```html example
<app-file-upload label="Attachments" multiple manual-upload></app-file-upload>
```

```ts example
import './app-file-upload.js';
import { sendFile } from './server.js';

document.querySelector('app-file-upload')!.upload = ({ file, signal, onProgress }) =>
  sendFile(file, signal, onProgress);
```

```tsx example
import { createFileUploadComponent } from '@local/picoui/file-upload/react';

import { sendFile } from './server.js';

const FileUpload = createFileUploadComponent();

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

## Errors

A failed file says why and can be tried again. The `error` is the app's own, shown below the list. Here every upload
fails.

```html example
<app-file-upload label="Attachments" multiple error="The storage is almost full."></app-file-upload>
```

```ts example
import './app-file-upload.js';

document.querySelector('app-file-upload')!.upload = async () => {
  throw new Error('The server did not answer');
};
```

```tsx example
import { createFileUploadComponent } from '@local/picoui/file-upload/react';

const FileUpload = createFileUploadComponent();

const upload = async () => {
  throw new Error('The server did not answer');
};

function Example() {
  return <FileUpload label="Attachments" multiple error="The storage is almost full." upload={upload} />;
}
```

## Layout

The dropzone is below the list, or above it (`dropzone-position="top"`). The `density` is the height of the rows. With
`remove-done`, an uploaded file leaves the list after a moment, e.g. because the app shows it elsewhere.

```html example
<app-file-upload
  label="Attachments"
  multiple
  dropzone-position="top"
  density="compact"
  remove-done
></app-file-upload>
```

```ts example
import './app-file-upload.js';
import { sendFile } from './server.js';

document.querySelector('app-file-upload')!.upload = ({ file, signal, onProgress }) =>
  sendFile(file, signal, onProgress);
```

```tsx example
import { createFileUploadComponent } from '@local/picoui/file-upload/react';

import { sendFile } from './server.js';

const FileUpload = createFileUploadComponent();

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

## Own texts and look

The slots `prompt`, `icon` and `limits` replace the parts of the dropzone. The theme is given when the class (React: the
component) is made; `app-invoice-upload` has one of `createFileUploadTheme()`.

```html example
<app-invoice-upload label="Invoices" multiple>
  <span slot="prompt">Drop your invoices here or</span>
</app-invoice-upload>
```

```ts example
import './app-file-upload.js';
import { sendFile } from './server.js';

document.querySelector('app-invoice-upload')!.upload = ({ file, signal, onProgress }) =>
  sendFile(file, signal, onProgress);
```

```tsx example
import { createFileUploadComponent } from '@local/picoui/file-upload/react';
import { createFileUploadTheme } from '@local/picoui/file-upload/themes';

import { sendFile } from './server.js';

const FileUpload = createFileUploadComponent({
  theme: createFileUploadTheme({
    borderRadius: '2px',
    buttonBorderRadius: '2px',
    dragOverBorderColor: 'light-dark(#0ca678, #20c997)',
    focusRingColor: 'light-dark(#0ca678, #20c997)',
    progressColor: 'light-dark(#0ca678, #20c997)',
  }),
});

function Example() {
  return (
    <FileUpload
      label="Invoices"
      multiple
      prompt="Drop your invoices here or"
      upload={({ file, signal, onProgress }) => sendFile(file, signal, onProgress)}
    />
  );
}
```
