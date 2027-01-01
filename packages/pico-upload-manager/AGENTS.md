# pico-upload-manager

`<ui-upload-manager>` (`UploadManagerElement`; React's and Vue's `UploadManager`): the files of one place, e.g. the
attachments of a record, in a table with their upload, download, renaming and deleting.

How code, styles, texts and docs are written: picoui's `CONVENTIONS.md` (`packages/picoui`).

## The package

- A package of its own, not a part of picoui: a feature of an app (a domain, a fixed composition), not a UI element. It
  has no third-party library, only `picoui`, and for their entries React and Vue, as peer dependencies.
- Built on picoui's internal entries, which may change with every version: so a release needs exactly the version of picoui
  released with it (the root's `scripts/release.ts`).
- The entries: `pico-upload-manager` (the class, `defaultFileTypes`, the types; registers nothing), `/upload-manager`
  (registers the tag), `/react`, `/vue`, `/locales/*.json`.
- An icon copied into `icons.ts` has its entry in `THIRD-PARTY-NOTICES.md`.

## The element

- `service` (`UploadService | null`; `null`: empty): the app's server as functions (`list`, `upload`, `delete`; optional
  `rename`, `commit`, `discard`). Another one is another place: the table starts anew, so React and Vue get the same
  object on every render.
- `list` gives all files; the search, the filters, the sort and the pages are in memory (`localPage()`), and every load
  asks the service again.
- `heading`, `fileTypes` (the type filter's choices, in capitals; `[]`: no such filter) and the language change the table
  in place; `uploadPosition` and `uploadMode` make it anew.
- `reload()`. No events: what the user does goes to the service.
- A subclass bound to one system may set `service` itself, e.g. from an attribute of its own.

## The table

- picoui's data table: searchable, reloadable, compact, the pager in the toolbar, 25 rows a page. Name (a download link),
  type (the extension in capitals), size, date, author; sorted by name.
- The part `table`: its height limit is `40em`, then its rows scroll; a page sets another `max-height` on the part.
- The actions: per row download, rename (only where the service can) and delete; "Delete" for the selected rows; one menu
  "Download": all files as ZIP or TAR.GZ; with a selection, in the selection bar, the selected file as it is or
  gzipped, or the selected ones as ZIP or TAR.GZ (the table shows there only what acts on the selection).
- The context menu has each of them once: "Rename", "Delete" and the menu "Download", not the row's own "Download" and
  "Delete file".
- An archive is made in the browser (`archive/`, no dependency), each file fetched from its `url` when it is packed; a
  toast tells it is packing, then done or the error.

## The upload

- picoui's file upload (`ManagedUpload`, a subclass): each file goes to the service at once, the table loads again after
  each. A failed one stays in its list.
- `inline`: below the table. `drawer`: an action "Upload" opens a drawer of the dialogs with the same element, moved there
  and back in one task, so uploads go on while it is closed; a failure then is a toast.
- `staged`: the uploaded files stay in the list until `commit(ids)` adds them ("Add files" below the dropzone, the
  drawer's Apply) or `discard(ids)` forgets them ("Discard", the drawer's Cancel after a question, the element leaving the
  page, another service or mode). Not while a file still uploads or failed. A service without `commit`: an error, and the
  element is empty.

## Dialogs and toasts

- Renaming: the dialogs' prompt, the name selected without its extension (`selection`); it stays open until the
  service did it (`process`), a refusal is its note. Deleting asks first, and names several files.
- Both in the provider the element is in. The dialogs are the element's and go with it; the toasts are one stack for all
  managers in a provider (`toasts.ts`), else they would lie over one another.
- The texts: the namespace `uiUploadManager`, the English master in `texts/en.ts`, the messages in `locales/`.

## Layout

- `src/main/`: `upload-manager-element.ts` (the element), `files-table.ts` (the columns, the filters, the actions),
  `uploaded-files.ts` (the rows, the page of a query; no DOM), `file-dialogs.ts`, `downloads.ts`, `archive/`,
  `managed-upload.ts`, `toasts.ts`, `format.ts`, `icons.ts`, `texts/`, `api.ts` (the types), and the entries `index.ts`,
  `upload-manager.ts`, `react.ts`, `vue.ts`.
- `src/test/`: in Chromium only (modal dialogs, compressing streams).
- `npm run build` needs the built picoui (its type declarations), so the root's builds that first.
- `explorer-pages.ts`: the page "Upload manager" for picoui's explorer, in the category `files`; its Markdown is in
  `src/explorer/upload-manager/` (see picoui's `AGENTS.md`, "Explorer").
