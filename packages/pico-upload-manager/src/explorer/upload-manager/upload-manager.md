# Upload manager

The files of one place, with the package `pico-upload-manager`: a table with search, filters and paging, and the upload,
the download, the renaming and the deleting of a file.

## Files

The `service` is your server: functions that list, upload, rename and delete files. A file of the same name replaces the
old one.

```html example
<ui-upload-manager class="app-files" heading="Attachments"></ui-upload-manager>
```

```ts example
import { createFileService } from './server.js';

const service = createFileService();

document.querySelector('ui-upload-manager')!.service = service;
```

```tsx example
import { UploadManager } from 'pico-upload-manager/react';

import { createFileService } from './server.js';

const service = createFileService();

function Example() {
  return <UploadManager className="app-files" heading="Attachments" service={service} />;
}
```

```vue example
<script setup lang="ts">
import { UploadManager } from 'pico-upload-manager/vue';

import { createFileService } from './server.js';

const service = createFileService();
</script>

<template>
  <UploadManager class="app-files" heading="Attachments" :service="service" />
</template>
```

## In a drawer

The dropzone is in a drawer, opened by the action "Upload" of the table.

```html example
<ui-upload-manager class="app-files" heading="Attachments" upload-position="drawer"></ui-upload-manager>
```

```ts example
import { createFileService } from './server.js';

const service = createFileService();

document.querySelector('ui-upload-manager')!.service = service;
```

```tsx example
import { UploadManager } from 'pico-upload-manager/react';

import { createFileService } from './server.js';

const service = createFileService();

function Example() {
  return <UploadManager className="app-files" heading="Attachments" uploadPosition="drawer" service={service} />;
}
```

```vue example
<script setup lang="ts">
import { UploadManager } from 'pico-upload-manager/vue';

import { createFileService } from './server.js';

const service = createFileService();
</script>

<template>
  <UploadManager class="app-files" heading="Attachments" upload-position="drawer" :service="service" />
</template>
```

## Staged

The uploaded files are added only when the user confirms them, else discarded. The service has `commit` and `discard`
for it.

```html example
<ui-upload-manager class="app-files" heading="Attachments" upload-mode="staged"></ui-upload-manager>
```

```ts example
import { createStagedFileService } from './server.js';

const service = createStagedFileService();

document.querySelector('ui-upload-manager')!.service = service;
```

```tsx example
import { UploadManager } from 'pico-upload-manager/react';

import { createStagedFileService } from './server.js';

const service = createStagedFileService();

function Example() {
  return <UploadManager className="app-files" heading="Attachments" uploadMode="staged" service={service} />;
}
```

```vue example
<script setup lang="ts">
import { UploadManager } from 'pico-upload-manager/vue';

import { createStagedFileService } from './server.js';

const service = createStagedFileService();
</script>

<template>
  <UploadManager class="app-files" heading="Attachments" upload-mode="staged" :service="service" />
</template>
```

## Only some actions

Without `rename`, the service has no such action. `fileTypes` are the choices of the filter "Type"; none, no such filter.

```html example
<ui-upload-manager class="app-files" heading="Attachments"></ui-upload-manager>
```

```ts example
import { createFileService } from './server.js';

const { list, upload, delete: remove } = createFileService();
const service = { list, upload, delete: remove };

const manager = document.querySelector('ui-upload-manager')!;

manager.fileTypes = [];
manager.service = service;
```

```tsx example
import { UploadManager } from 'pico-upload-manager/react';

import { createFileService } from './server.js';

const { list, upload, delete: remove } = createFileService();
const service = { list, upload, delete: remove };

function Example() {
  return <UploadManager className="app-files" heading="Attachments" fileTypes={[]} service={service} />;
}
```

```vue example
<script setup lang="ts">
import { UploadManager } from 'pico-upload-manager/vue';

import { createFileService } from './server.js';

const { list, upload, delete: remove } = createFileService();
const service = { list, upload, delete: remove };
</script>

<template>
  <UploadManager class="app-files" heading="Attachments" :file-types="[]" :service="service" />
</template>
```

## Errors

A failed load has a button to try again in the table. Here the first one fails.

```html example
<ui-upload-manager class="app-files" heading="Attachments"></ui-upload-manager>
```

```ts example
import { createFileService } from './server.js';

const { list, ...others } = createFileService();

let attempts = 0;

const service = {
  ...others,
  list: async (signal: AbortSignal) => {
    attempts++;

    if (attempts === 1) {
      throw new Error('The server did not answer.');
    }

    return list(signal);
  },
};

document.querySelector('ui-upload-manager')!.service = service;
```

```tsx example
import { UploadManager } from 'pico-upload-manager/react';

import { createFileService } from './server.js';

const { list, ...others } = createFileService();

let attempts = 0;

const service = {
  ...others,
  list: async (signal: AbortSignal) => {
    attempts++;

    if (attempts === 1) {
      throw new Error('The server did not answer.');
    }

    return list(signal);
  },
};

function Example() {
  return <UploadManager className="app-files" heading="Attachments" service={service} />;
}
```

```vue example
<script setup lang="ts">
import { UploadManager } from 'pico-upload-manager/vue';

import { createFileService } from './server.js';

const { list, ...others } = createFileService();

let attempts = 0;

const service = {
  ...others,
  list: async (signal: AbortSignal) => {
    attempts++;

    if (attempts === 1) {
      throw new Error('The server did not answer.');
    }

    return list(signal);
  },
};
</script>

<template>
  <UploadManager class="app-files" heading="Attachments" :service="service" />
</template>
```
