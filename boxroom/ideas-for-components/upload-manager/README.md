# The upload manager

Kept here, not a part of picoui, not built or tested: it is an application feature (a domain, a fixed composition), not
a UI element.

- The folders are those of `packages/picoui`, so the relative imports fit there.
- Only its own part of shared files is here: `src/main/texts/en.ts`, `locales/`. The rest (the entries, the demo's page list) is to
  be added again.
- Its archives (`src/main/components/shared/archive/`): `createZip()`, `createTar()` (also gzipped), `createGzip()`, each a
  `Blob` made in the browser, without a dependency.
- Open: its React component.

## What it is

The files of one place (a page, a record): `UploadManagerElement` (`<ui-upload-manager>`), built
from this package's own parts.

- Use:
  ```ts
  manager.service = { list, upload, delete, rename }; // <ui-upload-manager heading="Attachments">
  ```
- A plain class, like every element here (no factory, no class config): `heading` (the attribute, the table's title),
  `service` (`UploadService | null`; `null`: empty), `uploadPosition` (`upload-position`: `inline`, `drawer`),
  `uploadMode` (`upload-mode`: `direct`, `staged`; staged needs the service's `commit`, else a `TypeError` when the
  table is set up), `fileTypes` (the type filter's options, in capitals; `[]`: none), `reload()`. An invalid
  attribute is the default, an invalid property throws a `RangeError`.
- The data: `UploadService` (`list`, `upload`, `delete`; optional `rename`, `commit`, `discard`), `UploadedFile`
  (`name`, `size`, `author?`, `date`, `url`). `list` gives all files: the search, the filters, the sort and the
  paging are in memory (`localPage()`), every load asks the service again.
- No service of the class: a subclass bound to one system (a wiki's pages) sets `service` itself, e.g. from an
  attribute of its own (`observedAttributes` with the manager's, `super.attributeChangedCallback()`).
- The theme and the texts are the provider's: the table's and the buttons' by themselves; the texts the keys
  `uploadManager…` of the namespace `ui`; a change of the language sets the filters' labels again.
  - Its file upload is the package's (`ManagedUpload`, a subclass of `FileUploadElement`,
    `internal-upload-manager-upload-<n>`), which asks the provider itself: in the drawer, that of the drawer's place.
  - The dialogs and the toasts: one controller each for all managers, made with the first, in their default place
    (the page's provider). A manager in a nested provider has its dialogs in the page's theme.
- Inside its shadow root: the data table (`internal-upload-manager-table-<n>`, the part `table`; searchable,
  reloadable, compact, the pager in the toolbar, 25 rows a page of 10, 25, 50, 100), the file upload below it, the
  staged files' buttons (this package's button). The height: the table's `40rem` (a rule of the page on the part
  wins), then its rows scroll; the upload's `15rem`.
- The table: Name (a download link), Type (the extension in capitals), Size, Uploaded, Uploaded by; sorted by name.
  Filters: name and author (text), type, size (small < 100 kB, medium < 1 MB, large), the upload date (a range).
- The actions: per row download, rename (only with the service's `rename`) and delete; "Delete" for the selected
  rows; a menu "Download": "Selected file" (as it is) and "Selected file as GZ" while one is selected, "Selected
  files as ZIP" and "… as TAR.GZ", "All files as ZIP" and "… as TAR.GZ" (every file of the service, in both bars: a
  general action and a selection's that ignores the rows). An archive is made in the browser (`shared/archive/`),
  each file fetched from its `url` (another server needs CORS), with a toast while packing, then done or the error.
- The upload: inline, the file upload below the table (several files, compact); each file goes to the service at
  once, the table loads again after each, an uploaded file leaves the list by itself. In a drawer: an action
  "Upload" opens a drawer of the dialogs with the same file upload (moved there and back, so uploads go on while it
  is closed; a failure then is a toast).
- Staged: the uploaded files stay in the list until `commit(ids)` adds them ("Add files" below the dropzone, or the
  drawer's Apply) or `discard(ids)` forgets them ("Discard"; the drawer's Cancel after the dialogs' discard
  question; the manager leaving the page; another service or mode). No commit while a file still uploads or failed.
- Rename: a form dialog with a text field of this package (the name selected without its extension); it stays open
  until the service renamed it, a refusal is its note, an empty name too. Delete asks first (critical, the names
  listed when several), in a scope; then a toast.
- Files of `src/main/components/upload-manager/`: `upload-manager-element.ts`, `uploaded-files.ts` (the rows, the
  size classes, the page of a query), `managed-upload.ts` (its file upload), `icons.ts`,
  `format.ts` (sizes, dates). The API types: `src/main/api/upload-manager/upload-manager.ts`.
- Tests: `src/test/components/upload-manager/` (`upload-manager.browser.test.ts`: the dialogs, the toasts and the
  archives need a browser; `uploaded-files.test.ts`). Demo: the page "Upload manager"
  (`src/demo/upload-manager/upload-manager.md`, see "Pages written in Markdown"; its made-up service `server.ts`; its tables limited
  to `20rem` by the part `table`, so their rows scroll).
