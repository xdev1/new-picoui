# Upload manager

The files of one place, e.g. the attachments of a record: a table with search, filters and paging, and the upload, the
download, the renaming and the deleting of a file.

## Files

The `service` is the app's server: functions that list, upload, rename and delete files. Without `rename`, there is no
such action. A file of the same name replaces the old one.

```html example only
<ui-upload-manager class="app-files" heading="Attachments"></ui-upload-manager>
```

```ts example
import '@local/picoui/upload-manager';

import { createFileService } from './server.js';

document.querySelector('ui-upload-manager')!.service = createFileService();
```

## In a drawer

With `upload-position="drawer"` the dropzone is in a drawer, opened by the action "Upload" of the table.

```html example only
<ui-upload-manager class="app-files" heading="Attachments" upload-position="drawer"></ui-upload-manager>
```

```ts example
import '@local/picoui/upload-manager';

import { createFileService } from './server.js';

document.querySelector('ui-upload-manager')!.service = createFileService();
```

## Staged

With `upload-mode="staged"` the uploaded files are added only when the user confirms them, else discarded. The service
has `commit` and `discard` for it.

```html example only
<ui-upload-manager class="app-files" heading="Attachments" upload-mode="staged"></ui-upload-manager>
```

```ts example
import '@local/picoui/upload-manager';

import { createStagedFileService } from './server.js';

document.querySelector('ui-upload-manager')!.service = createStagedFileService();
```

## Errors

A failed load has its message in the table, with a button to try again. Here the first one fails.

```html example only
<ui-upload-manager class="app-files" heading="Attachments"></ui-upload-manager>
```

```ts example
import '@local/picoui/upload-manager';

import { createFileService } from './server.js';

const service = createFileService();

let attempts = 0;

document.querySelector('ui-upload-manager')!.service = {
  ...service,
  list: async (signal) => {
    attempts++;

    if (attempts === 1) {
      throw new Error('The server did not answer.');
    }

    return service.list(signal);
  },
};
```
