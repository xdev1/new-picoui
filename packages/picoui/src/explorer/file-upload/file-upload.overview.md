# File upload

A place to drop files, with the list of them and their progress. The sending is the app's, a function per file. In a
form it is a field, whose value is what the server answered.

## Live demo

```html live
<ui-file-upload label="Attachments" multiple></ui-file-upload>
```

```ts live
import 'picoui/file-upload';

import { sendFile } from './server.js';

document.querySelector('ui-file-upload')!.upload = ({ file, signal, onProgress }) => sendFile(file, signal, onProgress);
```

## When to use

- Files that are sent while the user fills in the rest of the form: attachments, a document, pictures.
- Several files with their own progress, each to remove or to send again.
- Limits the user should see before choosing: the kinds of files, their size, their number.

When not:

- The file's bytes should go with the form itself: an `<input type="file">`. The file upload sends first, and the form
  gets the server's answers.
- A picture to crop or to edit before sending: an editor of the app's.

## Features

- **Drop or browse**: the whole element is the drop target, "Browse" opens the file dialog. See
  [Upload](#file-upload/upload).
- **A field of the form**: its value the results of the uploaded files. See [In a form](#file-upload/in-a-form).
- **Limits**: the kinds of files, the size of a file, the number of files. See [Limits](#file-upload/limits).
- **Previews** of pictures. See [Previews](#file-upload/previews).
- **A manual start**: the files wait until the user sends them. See [Manual start](#file-upload/manual-start).
- **Errors**: a failed file says why and can be tried again. See [Errors](#file-upload/errors).
- **Layout**: the rows' density, the drop line above or below the list. See [Layout](#file-upload/layout).
- **Own texts and look**: the drop area's icon, prompt and hints. See
  [Own texts and look](#file-upload/own-texts-and-look).

## Good to know

- Where the files go is the app's alone: without an `upload` function they wait until it is set.
- A value cannot be set: a browser lets no script make files. The app reads the items on `change`.
- Its error is always below it, in the flow, whatever the theme's placement of errors.
- A file that breaks a limit is not sent: it stays in the list with its reason, for the user to remove.

[Try its settings in the playground →](#file-upload/playground): a control per attribute, sample files to drop, and a
server that fails on request.
