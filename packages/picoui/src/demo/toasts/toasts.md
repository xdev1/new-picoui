# Toasts

Short notes in a corner of the window, which go by themselves and do not interrupt the user. The toasts have the theme and
the language of the app root around them.

## Messages

A text each. `info`, `success`, `warn` and `error` differ in their icon and their color. The time a toast has left is the
ring around its close button; it stands still while the pointer is on the toast.

```html example
<ui-button data-info>Info</ui-button>
<ui-button data-success>Success</ui-button>
<ui-button data-warn>Warning</ui-button>
<ui-button data-error>Error</ui-button>
```

```ts example
import { createToastsController } from '@local/picoui';
import '@local/picoui/button';

const toasts = createToastsController();

function onClick(selector: string, action: () => void) {
  document.querySelector(selector)!.addEventListener('click', action);
}

onClick('[data-info]', () => toasts.info('The report is ready.'));
onClick('[data-success]', () => toasts.success('Your changes were saved.'));
onClick('[data-warn]', () => toasts.warn('Three files were skipped.'));
onClick('[data-error]', () => toasts.error('The server could not be reached.'));
```

```tsx example
import { Button, useToasts } from '@local/picoui/react';

function Example() {
  const toasts = useToasts();

  return (
    <>
      <Button onClick={() => toasts.info('The report is ready.')}>Info</Button>{' '}
      <Button onClick={() => toasts.success('Your changes were saved.')}>Success</Button>{' '}
      <Button onClick={() => toasts.warn('Three files were skipped.')}>Warning</Button>{' '}
      <Button onClick={() => toasts.error('The server could not be reached.')}>Error</Button>
    </>
  );
}
```

## Title

A toast with more than its text is an object: the `message`, and a `title` above it.

```html example
<ui-button>Save</ui-button>
```

```ts example
import { createToastsController } from '@local/picoui';
import '@local/picoui/button';

const toasts = createToastsController();

document.querySelector('ui-button')!.addEventListener('click', () => {
  toasts.success({ title: 'Saved', message: 'The draft is on the server.' });
});
```

```tsx example
import { Button, useToasts } from '@local/picoui/react';

function Example() {
  const toasts = useToasts();

  const show = () => {
    toasts.success({ title: 'Saved', message: 'The draft is on the server.' });
  };

  return <Button onClick={show}>Save</Button>;
}
```

## Automatic titles

With `autoTitles`, a toast without a title gets the word of its type, in the language of the app.

```html example
<ui-button data-success>Success</ui-button>
<ui-button data-warn>Warning</ui-button>
```

```ts example
import { createToastsController } from '@local/picoui';
import '@local/picoui/button';

const toasts = createToastsController({ autoTitles: true });

document.querySelector('[data-success]')!.addEventListener('click', () => {
  toasts.success('Your changes were saved.');
});

document.querySelector('[data-warn]')!.addEventListener('click', () => {
  toasts.warn('Three files were skipped.');
});
```

```tsx example
import { useEffect } from 'react';

import { Button, useToasts } from '@local/picoui/react';

function Example() {
  const toasts = useToasts();

  useEffect(() => toasts.configure({ autoTitles: true }), [toasts]);

  return (
    <>
      <Button onClick={() => toasts.success('Your changes were saved.')}>Success</Button>{' '}
      <Button onClick={() => toasts.warn('Three files were skipped.')}>Warning</Button>
    </>
  );
}
```

## Action

A button in the toast, e.g. to undo. The toast closes with the click, unless `onClick` returns `false`.

```html example
<ui-button>Archive</ui-button>
<p>Result: <output>–</output></p>
```

```ts example
import { createToastsController } from '@local/picoui';
import '@local/picoui/button';

const toasts = createToastsController();
const output = document.querySelector('output')!;

document.querySelector('ui-button')!.addEventListener('click', () => {
  output.value = 'Archived';

  toasts.info({
    message: 'The message was archived.',
    duration: 8000,
    actions: [{
      label: 'Undo',
      onClick: () => {
        output.value = 'Restored';
      },
    }],
  });
});
```

```tsx example
import { useState } from 'react';

import { Button, useToasts } from '@local/picoui/react';

function Example() {
  const toasts = useToasts();
  const [result, setResult] = useState('–');

  const archive = () => {
    setResult('Archived');

    toasts.info({
      message: 'The message was archived.',
      duration: 8000,
      actions: [{ label: 'Undo', onClick: () => setResult('Restored') }],
    });
  };

  return (
    <>
      <Button onClick={archive}>Archive</Button>
      <p>
        Result: <output>{result}</output>
      </p>
    </>
  );
}
```

## Loading

A loading toast stays until the app changes it: every call gives a handle, whose `set` replaces the toast and whose
`dismiss` closes it.

```html example
<ui-button>Export</ui-button>
```

```ts example
import { createToastsController } from '@local/picoui';
import '@local/picoui/button';

import { exportReport } from './server.js';

const toasts = createToastsController();

document.querySelector('ui-button')!.addEventListener('click', async () => {
  const toast = toasts.loading('Exporting…');
  const file = await exportReport();

  toast.set({ type: 'success', message: `${file} was exported.` });
});
```

```tsx example
import { Button, useToasts } from '@local/picoui/react';

import { exportReport } from './server.js';

function Example() {
  const toasts = useToasts();

  const start = async () => {
    const toast = toasts.loading('Exporting…');
    const file = await exportReport();

    toast.set({ type: 'success', message: `${file} was exported.` });
  };

  return <Button onClick={start}>Export</Button>;
}
```

## Promise

The same in one call: a loading toast until the promise settles, then its result or its error. The call gives the promise
back, so the app still handles a failure itself (here it does nothing more).

```html example
<ui-button data-file="rows.csv">Import</ui-button>
<ui-button data-file="broken.csv">Import a broken file</ui-button>
```

```ts example
import { createToastsController } from '@local/picoui';
import '@local/picoui/button';

import { importRows } from './server.js';

const toasts = createToastsController();

function start(file: string) {
  toasts
    .promise(importRows(file), {
      loading: 'Importing…',
      success: (count) => `${count} rows were imported.`,
      error: (error) => ({ title: 'The import failed', message: (error as Error).message }),
    })
    .catch(() => {});
}

for (const button of document.querySelectorAll('ui-button')) {
  button.addEventListener('click', () => start(button.dataset['file']!));
}
```

```tsx example
import { Button, useToasts } from '@local/picoui/react';

import { importRows } from './server.js';

function Example() {
  const toasts = useToasts();

  const start = (file: string) => {
    toasts
      .promise(importRows(file), {
        loading: 'Importing…',
        success: (count) => `${count} rows were imported.`,
        error: (error) => ({ title: 'The import failed', message: (error as Error).message }),
      })
      .catch(() => {});
  };

  return (
    <>
      <Button onClick={() => start('rows.csv')}>Import</Button>{' '}
      <Button onClick={() => start('broken.csv')}>Import a broken file</Button>
    </>
  );
}
```

## Duration

A toast closes after five seconds. `duration` is another time in milliseconds; `Infinity`: it stays until the user closes it,
or the app does.

```html example
<ui-button data-short>Two seconds</ui-button>
<ui-button data-sticky>Stays</ui-button>
<ui-button data-dismiss variant="subtle">Dismiss all</ui-button>
```

```ts example
import { createToastsController } from '@local/picoui';
import '@local/picoui/button';

const toasts = createToastsController();

function onClick(selector: string, action: () => void) {
  document.querySelector(selector)!.addEventListener('click', action);
}

onClick('[data-short]', () => toasts.info({ message: 'Copied.', duration: 2000 }));
onClick('[data-sticky]', () => toasts.warn({ message: 'The license ends today.', duration: Infinity }));
onClick('[data-dismiss]', () => toasts.dismissAll());
```

```tsx example
import { Button, useToasts } from '@local/picoui/react';

function Example() {
  const toasts = useToasts();

  return (
    <>
      <Button onClick={() => toasts.info({ message: 'Copied.', duration: 2000 })}>Two seconds</Button>{' '}
      <Button onClick={() => toasts.warn({ message: 'The license ends today.', duration: Infinity })}>Stays</Button>
      {' '}
      <Button variant="subtle" onClick={() => toasts.dismissAll()}>Dismiss all</Button>
    </>
  );
}
```

## Content

The message, the title, the icon and an action's label are a text or content of the app.

```html example
<ui-button>Export</ui-button>

<template>
  <span><strong>report.pdf</strong> was exported.</span>
</template>
```

```ts example
import { createToastsController } from '@local/picoui';
import '@local/picoui/button';

const toasts = createToastsController();
const content = document.querySelector('template')!.content;

document.querySelector('ui-button')!.addEventListener('click', () => {
  toasts.success({ message: content.cloneNode(true) });
});
```

```tsx example
import { Button, useToasts } from '@local/picoui/react';

function Example() {
  const toasts = useToasts();

  const show = () => {
    toasts.success({
      message: (
        <span>
          <strong>report.pdf</strong> was exported.
        </span>
      ),
    });
  };

  return <Button onClick={show}>Export</Button>;
}
```

## Placement

Where the toasts appear. `configure` replaces the settings, also for the toasts on the screen.

```html example
<ui-select-field label="Placement" value="bottom-end" required style="width: 14rem">
  <ui-option>bottom-end</ui-option>
  <ui-option>bottom-center</ui-option>
  <ui-option>bottom-start</ui-option>
  <ui-option>top-end</ui-option>
  <ui-option>top-center</ui-option>
  <ui-option>top-start</ui-option>
</ui-select-field>
<p><ui-button>Show a toast</ui-button></p>
```

```ts example
import type { ToastPlacement } from '@local/picoui';
import { createToastsController } from '@local/picoui';
import '@local/picoui/button';
import '@local/picoui/select-field';

const toasts = createToastsController();
const field = document.querySelector('ui-select-field')!;

field.addEventListener('change', () => {
  toasts.configure({ placement: field.value as ToastPlacement });
});

document.querySelector('ui-button')!.addEventListener('click', () => {
  toasts.info('The report is ready.');
});
```

```tsx example
import { useEffect, useState } from 'react';

import type { ToastPlacement } from '@local/picoui/react';
import { Button, SelectField, useToasts } from '@local/picoui/react';

const placements = ['bottom-end', 'bottom-center', 'bottom-start', 'top-end', 'top-center', 'top-start'];

function Example() {
  const toasts = useToasts();
  const [placement, setPlacement] = useState<ToastPlacement>('bottom-end');

  useEffect(() => toasts.configure({ placement }), [toasts, placement]);

  return (
    <>
      <SelectField
        label="Placement"
        required
        options={placements.map((value) => ({ value, label: value }))}
        value={placement}
        onChange={([value]) => setPlacement(value as ToastPlacement)}
        style={{ width: '14rem' }}
      />
      <p>
        <Button onClick={() => toasts.info('The report is ready.')}>Show a toast</Button>
      </p>
    </>
  );
}
```

## Appearance

A light card, a dark one, or one filled with the color of its type.

```html example
<ui-select-field label="Appearance" value="light" required style="width: 14rem">
  <ui-option>light</ui-option>
  <ui-option>dark</ui-option>
  <ui-option>solid</ui-option>
</ui-select-field>
<p><ui-button>Show a toast</ui-button></p>
```

```ts example
import type { ToastAppearance } from '@local/picoui';
import { createToastsController } from '@local/picoui';
import '@local/picoui/button';
import '@local/picoui/select-field';

const toasts = createToastsController();
const field = document.querySelector('ui-select-field')!;

field.addEventListener('change', () => {
  toasts.configure({ appearance: field.value as ToastAppearance });
});

document.querySelector('ui-button')!.addEventListener('click', () => {
  toasts.success('Your changes were saved.');
});
```

```tsx example
import { useEffect, useState } from 'react';

import type { ToastAppearance } from '@local/picoui/react';
import { Button, SelectField, useToasts } from '@local/picoui/react';

const appearances = ['light', 'dark', 'solid'];

function Example() {
  const toasts = useToasts();
  const [appearance, setAppearance] = useState<ToastAppearance>('light');

  useEffect(() => toasts.configure({ appearance }), [toasts, appearance]);

  return (
    <>
      <SelectField
        label="Appearance"
        required
        options={appearances.map((value) => ({ value, label: value }))}
        value={appearance}
        onChange={([value]) => setAppearance(value as ToastAppearance)}
        style={{ width: '14rem' }}
      />
      <p>
        <Button onClick={() => toasts.success('Your changes were saved.')}>Show a toast</Button>
      </p>
    </>
  );
}
```

## Stacked

Several toasts lie on each other as a pile, which opens under the pointer.

```html example
<ui-button>Add a toast</ui-button>
```

```ts example
import { createToastsController } from '@local/picoui';
import '@local/picoui/button';

const toasts = createToastsController({ stacked: true });

let count = 0;

document.querySelector('ui-button')!.addEventListener('click', () => {
  count++;
  toasts.info(`Message ${count}`);
});
```

```tsx example
import { useEffect, useRef } from 'react';

import { Button, useToasts } from '@local/picoui/react';

function Example() {
  const toasts = useToasts();
  const count = useRef(0);

  useEffect(() => toasts.configure({ stacked: true }), [toasts]);

  const add = () => {
    count.current++;
    toasts.info(`Message ${count.current}`);
  };

  return <Button onClick={add}>Add a toast</Button>;
}
```

## Limit

`maxVisible` is the most toasts on the screen. A further one pushes out the oldest; with `overflow: 'queue'` it waits until
there is room.

```html example
<ui-button>Add a toast</ui-button>
```

```ts example
import { createToastsController } from '@local/picoui';
import '@local/picoui/button';

const toasts = createToastsController({ maxVisible: 2, overflow: 'queue' });

let count = 0;

document.querySelector('ui-button')!.addEventListener('click', () => {
  count++;
  toasts.info(`Message ${count}`);
});
```

```tsx example
import { useEffect, useRef } from 'react';

import { Button, useToasts } from '@local/picoui/react';

function Example() {
  const toasts = useToasts();
  const count = useRef(0);

  useEffect(() => toasts.configure({ maxVisible: 2, overflow: 'queue' }), [toasts]);

  const add = () => {
    count.current++;
    toasts.info(`Message ${count.current}`);
  };

  return <Button onClick={add}>Add a toast</Button>;
}
```
