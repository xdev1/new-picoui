# The file picker

- `FilePickerElement` (`<ui-file-picker>`): a modal dialog like a desktop's file picker, for the app's storage: the
  user moves through places and folders and chooses files or folders, or uploads new files, which are then chosen
  too. Rendered with `shared/vdom/` (JSX).
- No box of its own (`display: contents`): only its dialog shows, this package's dialog element in its shadow root
  (`extraWide` with places or a preview, else `wide`).
- The places and the folders are the app's storage, not the user's computer: a page cannot read its folders. Files
  from there come in through the upload.
- `open` (reflected): the app sets it to show the picker. A choice, Cancel and the dialog's own close requests
  (Escape, its close button) close it.
- Every part is there only when asked for, by a property or by what the service has: no setting that switches a
  part off.
- `select` (`FilePickerSelectDetail`: `entries`, and the `location` the picker was at): the user confirmed; the picker
  is closed already. `toggle` (a plain `Event`): it opened or closed. Neither bubbles. No `cancel`: a `toggle` to
  closed without a `select` before.
- What its parts tell inside (`input`, `change`, the places' and the path's `navigate`) does not leave the element.
- It starts anew each time it opens: the start place, no search, nothing chosen, the sort by name, the first type
  filter, a new file upload. Another `service` while open likewise. The view stays: it is the property.
- Closed by itself (a choice, Cancel), it ends at once, not with the next render: opened again in the same task, it
  starts anew.
- Not a method of the dialogs' controller (`dialogs.file()`): it is set up once (a service, places, filters), not
  described per call, and the controller would load it for every app.

## The service

- `service` (`FilePickerService | null`; `null`: nothing to choose): the app's storage as functions. Each gets the
  location (`FilePickerLocation`): `place` (a place's id, `''` without places), `folder` (the id of the folder shown,
  `null`: the place itself) and `path` (the folders that lead there, `FilePickerFolder`: `id`, `name`).
- `list` (with a `signal`): the entries there (`FilePickerEntry`: `id`, `kind`, `name`, `size?`, `date?`, `type?`,
  `mediaType?`, `thumbnail?`). Asked for each location, and again after an upload and a new folder; the request
  before is aborted.
- `search?` (`query`, `signal`): what fits a typed text, there and below; asked 250 ms after the last letter, not for
  an empty text. Without it, the picker searches the names of the entries shown, at once.
- `upload?` (`file`, `signal`, `onProgress`): stores a file there and resolves its id. Without it, no upload.
- `createFolder?` (`name`): makes a folder there and resolves its id. Without it, no "New folder".
- The picker sorts and filters by type itself: a folder's entries are loaded at once. So a service only lists.

## The parts

- The places (`places`: `FilePickerPlace`, `id`, `label`, `icon?`, `section?`: its heading), at the side: this
  package's nav tree, whose `navigate` the picker cancels. A place is a root of the storage or a view over it
  ("Recent"): what is in it is what `list` gives for its id. None: no side. `place`: the one it opens with, else the
  first.
  - In a dialog narrower than `40em` (its own width): a select field above the entries in place of the side.
- The toolbar: Back and Forward (through the locations visited since it opened), Up, the path (this package's
  breadcrumb: the place, then the folders), the search, "New folder", and a button per view.
- The entries (`view`: `details`, `list`, `icons`; `views`: those the user may switch between, one: no buttons; the
  user's switch sets `view`):
  - `details`: one grid for the header and the rows. After the name the `columns`: the picker's own by their id
    (`type`, `size`, `date`), and the app's (`FilePickerColumn`: `id`, `label`, `value`, `sortValue?`, `align?`). A
    click on a header sorts by it, a second one the other way round.
  - `list`: the names alone. `icons`: tiles with a large picture, as many in a row as fit.
  - Always the folders first; equal entries by their names, numbers in them by their value.
  - An entry's picture is its `thumbnail`, else the icon of its kind. Its type is its `type`, else "Folder" or a
    file's extension in capitals.
- The type filter (`filters`: `FilePickerFilter`, `label` and `accept`, like a file input's): a select below the
  entries; the first one at the start. It shows every folder and the files that fit (an extension by the name, a
  media type by `mediaType`, else by the usual extensions'), and is the upload's `accept`. One filter: no select.
- The upload: this package's file upload below the entries, into the folder shown. A stored file is chosen (without
  `multiple`: in place of the chosen one), the entries are listed again and it is scrolled into view. No choice while
  a file still uploads. Not where only folders are chosen. Closing aborts what still uploads; a file stored before
  stays stored: what becomes of it is the server's.
- "New folder": the dialogs' prompt over the picker; the service's refusal is shown as an error dialog. The new
  folder is listed, in view, with the tab stop.
- The preview (`preview`): a pane at the end with the picture, the name and the columns' texts of the entry with the
  tab stop. Not in a narrow dialog.
- Below the entries a status line: the number of entries shown and of the chosen ones.

## Choosing

- `mode`: `files` (the default), `folders` or `both`: what may be chosen. An entry of another kind is shown, a file
  dimmed.
- A click chooses an entry; with `multiple` a second one takes it back. What is chosen stays chosen in another
  folder, another place and a search.
- A double click opens a folder, and chooses and confirms a file (not with `multiple`).
- `folders`: with nothing chosen, Choose gives the folder shown; a place itself is no folder.
- A listbox (`role="listbox"`, `aria-multiselectable`), an entry an option. One tab stop (the row focused last, else
  the first chosen one, else the first): the arrows, Home and End move (in the icons by the tiles of a row), Space
  chooses, Enter opens a folder or chooses a file and confirms (with `multiple`: chooses), Backspace goes up. Down in
  the search goes to the entries. A folder opened or left from the list gives its list the focus.
- Without entries their place says why: "Loading…", "Nothing here", "No matches", or that loading failed, with "Try
  again"; the error itself is logged (`console.error`).

## React and Vue

- No component: `useFilePicker(options)` of `/react` and `/vue` gives a picker to open from code
  (`FilePickerHandle`), with its answer as a promise, like the dialogs'.
  ```ts
  const picker = useFilePicker({ service, places, multiple: true });

  const answer = await picker.pick(); // { canceled: true }, or { canceled: false, entries, location }
  ```
- The options (`FilePickerOptions`): the element's properties but `open`, each optional. React takes them on every
  render; Vue an object, or a function or a ref of one, which is followed.
- `pick(options?)`: opens it; its options are on top of the hook's, for that opening only. It resolves with a
  `FilePickerAnswer`, never rejects. A second call while it is open gives the first one's promise.
- An open picker keeps the options it opened with; those of a later render count from the next opening on. So a
  service made in a render does not start an open picker anew.
- The element is made with the first `pick()`, under an internal tag (`internal-file-picker-<n>`), in the provider
  element of the `AppRoot` around the component, and assigned to it: its theme and texts. Outside an `AppRoot` the
  hook throws. It goes with its component: who still waits gets `{ canceled: true }`.
- What the two share: `wrappers/file-picker.ts` (`createFilePickerHost`), its types in `wrappers/api/file-picker.ts`.

## The rest

- The look from the package's theme, no keys of its own. Parts: `places`, `toolbar`, `entries`, `entry`, `preview`.
  Texts: the keys `filePicker…`.
- Its controls are this package's (`internal-file-picker-dialog-<n>`, `-button-`, `-tooltip-`, `-text-field-`,
  `-select-field-`, `-nav-tree-`, `-breadcrumb-`, `-upload-`).
- Its icons (`icons.ts`) are Tabler's, each a CSS image drawn as a mask.
- Files of `src/main/components/file-picker/`: `file-picker-element.tsx`, `entries.ts` (the columns, the order, the
  type filter, the search of the names; no DOM), `styles.ts`, `icons.ts`.
- Not in it: a tree of the folders at the side, entries loaded while scrolling, renaming and deleting, a path to
  type, files chosen when it opens, a form field that shows what was chosen, until a page needs them.
- Tests: `src/test/components/file-picker/` (`entries.test.ts`; `file-picker.browser.test.ts`: a modal dialog),
  `src/test/react/use-file-picker.browser.test.tsx`, `src/test/vue/file-picker.browser.test.ts`. Explorer: the page
  "File picker" in "Forms" (`src/explorer/components/file-picker/file-picker.md`, see "Pages written in Markdown";
  its made-up storage `server.ts`).
