# Upload manager

The files of one place, e.g. the attachments of a record: listed, uploaded, downloaded, renamed and deleted. Your app
gives the functions that do it. A package of its own, `pico-upload-manager`, made of picoui's elements only.

## Live demo

```html live
<ui-upload-manager class="app-files" heading="Attachments"></ui-upload-manager>
```

```ts live
import { createFileService } from './server.js';

document.querySelector('ui-upload-manager')!.service = createFileService();
```

## When to use

- The files that belong to something: a record's attachments, a page's files, a project's documents.

When not:

- Files as a field of a form: the [file upload](#file-upload).
- Rows of your own with other columns or actions: the [data table](#data-table).

## Installing

```sh
npm install pico-upload-manager picoui
```

- The element: `import 'pico-upload-manager/upload-manager'` registers `<ui-upload-manager>`.
- React and Vue: the component `UploadManager` of `pico-upload-manager/react` and `pico-upload-manager/vue`.

## Features

- **Finding a file**: a search, filters by name, type, size, date and author, sorting and pages.
- **Uploading** below the table or [in a drawer](#upload-manager/in-a-drawer), several files at once, with their progress.
- **At once or confirmed**: files wait until the user adds them. See [Staged](#upload-manager/staged).
- **Downloading** a file, or many as one ZIP or TAR.GZ, packed in the browser.
- **Renaming and deleting**, with a question before a file is deleted.

## Properties

| Property         | Attribute         | What it is                                                                                     |
| ---------------- | ----------------- | ---------------------------------------------------------------------------------------------- |
| `service`        |                   | Your server's functions (below); `null`: the element is empty.                                 |
| `heading`        | `heading`         | The title above the table.                                                                     |
| `uploadPosition` | `upload-position` | Where the upload is: `inline` (below the table, the default) or `drawer`.                      |
| `uploadMode`     | `upload-mode`     | When a file is added: `direct` (once it is uploaded, the default) or `staged`.                 |
| `fileTypes`      |                   | The choices of the filter "Type", e.g. `['PDF', 'PNG']`; the usual ones by default, `[]` none. |

`reload()` loads the files again. The part `table` is the table: its `max-height` is `40em` by default.

## The service

| Function                               | What it does                                                                |
| -------------------------------------- | --------------------------------------------------------------------------- |
| `list(signal)`                         | Gives all files: `name`, `size`, `date`, `url` and, if known, the `author`. |
| `upload({ file, signal, onProgress })` | Stores a file; staged, it gives an id for it.                               |
| `delete(name)`                         | Deletes a file.                                                             |
| `rename(name, newName)`                | Optional. An error it throws is shown in the dialog.                        |
| `commit(ids)`, `discard(ids)`          | Only for `staged`: adds the uploaded files, or forgets them.                |

## Good to know

- All files are loaded at once, and searched and sorted in the browser: for some thousand files, not for a whole archive.
- A file's name is its key: unique in its place.
- An archive is made of the files' `url`s: those of another server must allow it (CORS).
- Its texts are in the namespace `uiUploadManager`; translations: `pico-upload-manager/locales/de.json`.

[Try its settings in the playground →](#upload-manager/playground): a control per attribute, sample files to drop, and a
server that fails on request.
