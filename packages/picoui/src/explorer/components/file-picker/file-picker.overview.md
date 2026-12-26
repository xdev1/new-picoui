# File picker

A dialog like a desktop's file picker, for the files your app has stored: places at its side, folders to move through,
files to choose, and new ones to upload from the user's computer.

## Live demo

```html live
<ui-cluster>
  <ui-button type="button">Attach files</ui-button>
  <ui-text>Chosen: <output>nothing yet</output></ui-text>
  <ui-file-picker multiple preview heading="Attach files"></ui-file-picker>
</ui-cluster>
```

```ts live
import 'picoui/button';
import 'picoui/file-picker';

import { createFileService, filters, places } from './server.js';

const picker = document.querySelector('ui-file-picker')!;
const output = document.querySelector('output')!;

picker.places = places;
picker.filters = filters;
picker.service = createFileService();

picker.addEventListener('select', (event) => {
  output.value = event.detail.entries.map((entry) => entry.name).join(', ');
});

document.querySelector('ui-button')!.addEventListener('click', () => {
  picker.open = true;
});
```

## When to use

- Attaching files that may be in the app already: a message's attachments, a page's pictures, a record's documents.
- Choosing one stored file (a template, a logo) or a folder (where to move or save something).

When not:

- Files of the user's computer as a field of a form: the [file upload](#file-upload).
- Managing the files of one place (renaming, deleting, downloading): the [upload manager](#upload-manager), a
  package of its own.

## In React and Vue

No component: the hook `useFilePicker(options)` gives a picker to open from code, mounted in the `AppRoot`. Its
options are the element's properties; `pick()` resolves when the user is done.

```ts
const picker = useFilePicker({ service, places, multiple: true });

const answer = await picker.pick(); // { canceled: true }, or { canceled: false, entries, location }
```

- `pick(options)` takes options on top, for that [opening only](#file-picker/per-opening).
- A picker that is open keeps the options it opened with.

## Features

- **[Places](#file-picker/places)** at the side, under headings of your own: roots of the storage, or views like
  "Recent".
- **Folders**: a double click opens one; Back, Forward, Up and the path lead back.
- **Three [views](#file-picker/views-and-preview)**: details with sortable columns, a list, icons with pictures.
- **[Own columns](#file-picker/own-columns)** in the details.
- **[Type filters](#file-picker/type-filters)**: "Images", "Documents", as in a desktop's dialog.
- **A search**: your server's, across folders, or the names of the entries shown.
- **Uploading** into the folder shown, with the progress; an uploaded file is chosen.
- **New folders**, where the service can make them.
- **A preview** of the entry with the focus.
- **[One or several](#file-picker/several-files)** entries, files or [folders](#file-picker/choosing-a-folder).

Each part is there only when it is asked for: [without all of them](#file-picker/plain) it is a list in a dialog.

## Properties

| Property   | Attribute  | What it is                                                                             |
| ---------- | ---------- | -------------------------------------------------------------------------------------- |
| `open`     | `open`     | Whether the dialog is shown; your app sets it to open the picker.                      |
| `service`  |            | Your storage as functions (below); `null`: nothing to choose.                          |
| `places`   |            | The places at the side: `id`, `label`, `icon`, `section` (its heading). None: no side. |
| `place`    | `place`    | The id of the place it opens with; without it, the first one.                          |
| `multiple` | `multiple` | Whether the user may choose several entries.                                           |
| `mode`     | `mode`     | What may be chosen: `files` (the default), `folders` or `both`.                        |
| `view`     | `view`     | `details` (the default), `list` or `icons`; the user's switch sets it.                 |
| `views`    |            | The views the user may switch between; one: no buttons.                                |
| `columns`  |            | The columns of the details after the name: `'type'`, `'size'`, `'date'`, and your own. |
| `filters`  |            | The type filter's choices: `label` and `accept` (`.pdf, image/*`). One: no select.     |
| `preview`  | `preview`  | Whether a pane shows the entry with the focus.                                         |
| `heading`  | `heading`  | The dialog's heading; without it "Choose a file", "Choose files" or "Choose a folder". |

## Events

| Event    | What it tells                                                                                           |
| -------- | ------------------------------------------------------------------------------------------------------- |
| `select` | The user confirmed: `event.detail.entries`, and the `location` the picker was at. It is closed already. |
| `toggle` | It opened or closed, by the user or your app; `open` says which. Closed without a `select`: canceled.   |

## The service

A location is `place` (a place's id), `folder` (the id of the folder shown, `null` for the place itself) and `path`
(the folders that lead there). Each function gets it.

| Function                                          | What it does                                                                                                                               |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `list({ …location, signal })`                     | Gives the entries there: `id`, `kind` (`file` or `folder`), `name`, and what is known of `size`, `date`, `type`, `mediaType`, `thumbnail`. |
| `search({ …location, query, signal })`            | Optional: what fits the text, there and below. Without it, the names shown are searched.                                                   |
| `upload({ …location, file, signal, onProgress })` | Optional: stores a file there and gives its id. Without it, no upload.                                                                     |
| `createFolder({ …location, name })`               | Optional: makes a folder there and gives its id; an error it throws is shown. Without it, no "New folder".                                 |

## Keyboard

| Key                  | What it does                                                            |
| -------------------- | ----------------------------------------------------------------------- |
| Down (in the search) | To the entries.                                                         |
| Arrows, Home, End    | Move through the entries.                                               |
| Space                | Chooses the entry; with `multiple` it also takes it back.               |
| Enter                | Opens a folder; chooses a file and confirms (with `multiple`: chooses). |
| Backspace            | To the folder above.                                                    |
| Escape               | Closes the picker without a choice.                                     |

## Good to know

- The places are your app's, not the user's computer: a page cannot read its folders. Files from there come in
  through the upload.
- It opens anew each time: the start place, no search, nothing chosen.
- A folder's entries are loaded at once and sorted in the browser, the folders first: for some hundred entries in a
  folder.
- An uploaded file stays stored when the user cancels: your server decides what becomes of it.
