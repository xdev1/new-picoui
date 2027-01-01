# The file upload

`FileUploadElement` (`<ui-file-upload>`): a file upload field of `picoui`, in its folder
`src/main/components/file-upload/`, built on the component library (`faceComponent`) like the other fields, with the
provider's theme (`Theme`) and texts (namespace `ui`, keys `fileUpload…`). The rules, the stack and the commands are
the package's (its `AGENTS.md`); this file adds the file upload's own.

## The element in the package (decided)

- In its own folder: `src/main/components/file-upload/` (its tests `src/test/components/file-upload/`, its page of the explorer
  `src/explorer/components/file-upload/`, its docs page `docs/file-upload.mdx`). Its spec: the sections below.
- `FileUploadElement` (`file-upload-element.ts`; `<ui-file-upload>`, registered by `picoui/all` and
  `picoui/file-upload`): a field like the others, on the component library (`faceComponent`, its props table), its
  theme (`Theme`) and texts (namespace `ui`, keys `fileUpload…`) its provider's, a change in place (the files and
  their uploads stay). No factory, no theme and no entry of its own.
  - Its buttons ("Browse", "Clear", "Upload all", a row's actions) are this package's (`internal-file-upload-button-<n>`,
    a row's `subtle` and square); the preview and the close button of its dialog stay native.
  - No theme keys of its own: the frame and the list from the theme's (`dividerColor`, `popupBorderRadius`,
    `accentColor` for the progress and the drop target, `hoverBackgroundColor` for a thumbnail); a done file in the
    badge's fixed `success` color; the tooltip the data table's (the text and the background colors swapped).
  - Its error is always below it, in the flow, whatever the theme's `errorPlacement`; like every field's, its
    first error (a custom error: the form is not submitted), the `error` slot's text too.
  - Its form value is the results of its uploaded files (`createHost`'s `formValue`); its render is imperative, in a
    controller's `hostUpdate` (the rows and the drop line again only when an option or the language changed).
- React and Vue: `FileUpload` of `/react` and `/vue`, their props from its class's props table. The label and the error
  are texts, the slots `icon`, `prompt` and `limits` content. No value to set (files cannot be made from one):
  `onChange(items)`, in Vue `@change` and no `v-model`; React's `bind` gets the results of the uploaded files
  (`wrappers/file-upload.ts`, `resultsOf`).

## Working rules

- Its API types: in its declaration, `src/main/api/elements/file-upload/file-upload-element.ts` (`FileItem`, `FileStatus`,
  `FileRejection`, `UploadFunction`, `UploadParams`, `FileUploadDensity`, `FileUploadDropzonePosition`), exported by
  name by the main entry, `/react` and `/vue`. The types of the component have its prefix (`FileUploadDensity`); `Upload…` only for the act of uploading
  (`UploadFunction`, `UploadParams`).
- What the element is for its users (its props, slots, parts and events, with their descriptions) is its declaration,
  `src/main/api/elements/file-upload/file-upload-element.ts`: a new one is declared there first.
- The user's documentation: `docs/file-upload.mdx`, its page on the documentation site: what it is, live examples
  (`docs/file-upload-example.astro`, the element with its attributes as props; `docs/file-upload-react-example.tsx`,
  the React component; both with the made-up upload of `docs/fake-upload.ts`), the quick start, uploading, limits,
  forms, the look, React, languages, and the API tables. A change of the public API changes the page too, in the same
  step.
- Always add behavior details we decide (also small ones) to this spec, in the same step as the code.

## Project layout

- `file-upload-element.ts`: `FileUploadElement` (the props table, the shadow DOM, the rendering of the list, the
  tooltip, the preview dialog, the focus, the form value and validity).
- `store.ts`: `FileUploadStore`, all state and behavior (validation, list, queue, abort), with `subscribe` and
  `getItems`; plain TypeScript, no DOM. It calls its listeners only when the list really changes.
- `accept.ts` (the `accept` matcher), `view.ts` (hints, status text, actions per status, sizes formatted in a
  locale), `preview.ts` (object URLs for image previews), `icons.ts` (the SVG icons: Tabler, with the license notice,
  including Tabler's `upload` for the drop area), `styles.ts` (`fileUploadStyles`, a themed stylesheet source).
- The English texts are in the package's `texts/en.ts`, the translations in its `locales/` (keys `fileUpload…`).
- `src/test/components/file-upload/`: `file-upload-element.test.ts` (the whole element, with the store and the view;
  jsdom), `file-upload-element.browser.test.ts` (form association, sizes, the provider, the focus), `accept.test.ts`.
- `src/explorer/components/file-upload/`: the page "File upload" of the explorer (`file-upload.md`, see "Pages written in Markdown" in
  the package's `AGENTS.md`), a view per topic, in every stack; `server.ts` is the made-up server.

## Code rules

- "Not set": the rule of `CONVENTIONS.md` ("Custom elements").
  - The string properties (`accept`, `name`, `label`, `error`) are `''`.
  - `maxFiles` and `maxFileSize`: whole numbers >= 0, `Infinity` by default (no limit); `Infinity` removes the
    attribute. `maxParallel`: a whole number >= 1, `3` by default. A missing or invalid attribute is the default; an
    invalid value throws a `RangeError`. `0` is a real limit (`maxFiles = 0`: no file allowed).
  - `upload`: `UploadFunction | null`, `null` by default.
- Runtime dependencies: none.

## CSS guidelines

- The CSS: `styles.ts`, a themed source (`var(--ui-…)` replaced by the theme's values, see `CONVENTIONS.md`).
- Never rely on the tag name: `:host`, not the tag.
- Sizes and spacings in `em` (the host has the theme's `largeFontSize`); the small texts (limits, size, status,
  error, tooltip) the theme's `smallFontSize`, the names and the prompt its `fontSize`. Icons are sized in `em` too
  (their `width`/`height` attributes are only a fallback).
- State with attributes: `data-*` (`data-dragging`, `data-status`, `data-tooltip-anchor`), `inert`, `hidden`.
  - Our rules set `display`, so `.root [hidden]` (last, and more specific than the `.x` rules) restores
    `display: none`.
- Responsive rules are container queries on the element's own width (`@container file-upload (…)`), never media
  queries on the screen width. They come directly after the default rules they change.
- Keyframes have the component's prefix (`file-upload-spin`, `file-upload-pulse`).

## Design decisions (decided)

- The component does not talk to a server itself. The app gives it an upload function (like `source` in
  the data table), so there are no URLs, headers or chunk settings in the API.
  - `upload({ file, signal, onProgress })` (`UploadParams`, one object: members are taken as needed and added without
    breaking) is called once per file and returns a promise. The component only tracks the
    state of each file.
    - The promise may resolve with a string (e.g. a server id): the form value of the file (see form association).
  - `signal` is an `AbortSignal`: the component aborts it when the user cancels a file, and when the element is
    removed from the page.
  - `onProgress` takes a fraction from 0 to 1.
  - Chunking, retries, resuming and headers are the business of the app's function (e.g. inside a helper).
- Shadow DOM (open). Styling from outside with the provider's theme and `::part()`, and `<slot>`s where the app can
  put its own content.
  - Slots (each with default content, replaced only when the app fills it): `icon` (the icon of the drop area),
    `prompt` (the text of the drop area, before the "Browse" button), `limits` (the hints in the drop area), `label`
    (our own label, default: the `label` attribute) and `error` (the error text, default: the `error` attribute). The
    rows of the list are not slots.
  - Configuration: simple values are attributes (kebab-case, e.g. `max-files`) reflected to properties (camelCase,
    e.g. `maxFiles`). Functions (`upload`) are properties only.
  - The look: the theme's keys, none of its own (see the package's `AGENTS.md`): the frame and the lines
    `dividerColor`, the frame's radius `popupBorderRadius`, the progress and the drop target `accentColor`, a
    thumbnail `hoverBackgroundColor`, the statuses `done` in the badge's fixed success color, `error` and `rejected`
    in `dangerColor`; the tooltip the data table's (the text and the background colors swapped).
  - Parts: `label`, `error`, `base` (the frame), `dropzone`, `browse-button`, `limits`, `upload-all-button`, `clear-button`,
    `list`, `row` (plus `row-<status>`, e.g. `row-error`), `thumbnail`, `name`, `size`, `progress`, `status`,
    `actions`, `action-button`, `tooltip`.
  - Properties set before the element is defined (e.g. by a framework) are taken over when it is upgraded.
- Rendering: imperative, in a reactive controller's `hostUpdate`. The rows and the drop line are rendered again only
  when an option (the store's options, `previews`) or the language changed; `density`, `dropzonePosition`, the label
  and the error only set their attributes and texts. The store's changes render the list at once and fire `change`.
- React and Vue: `FileUpload`, its props from the class's props table (see the package's `AGENTS.md`).
  - React: `onChange(items)` (gets `items` directly; the native event stays reachable via the ref), `ref` to the
    element. Uncontrolled. The slots `icon`, `prompt`, `limits` are `ReactNode` props, rendered into the element with
    `slot="…"`.
  - `bind`: a field of the app's form engine, `FieldBinding<readonly string[]>`. Its `name`, `required`, `label` and
    `error` go beneath the props (a prop given wins); on every `change` its `onChange` gets the results of the `done`
    files (`resultsOf`, before the prop's `onChange`), its `onBlur` is called when the focus leaves the element. Its
    `value` is not read (files cannot be made from results); a form's reset empties the element itself. The
    element's own messages show only after an `invalid` event, so in a form with `novalidate` only the app's `error`
    shows, until the app calls `reportValidity()` (e.g. for a bad input: failed or unfinished files).
  - Vue: `@change`, no `v-model`; the slots are Vue's.
- Boolean attributes switch something on, so every boolean defaults to `false` (HTML convention). Positive names, no
  verbs (like `<video controls>`):
  - `multiple`: several files (default: one file, like the native file input).
  - `manual-upload` (`manualUpload`): files wait as `ready` (default: upload right away).
  - `previews`: thumbnails of images (default: off).
  - `remove-done` (`removeDone`): uploaded files leave the list by themselves (default: they stay until removed).
  - `disabled`.
- `density`: `'compact' | 'normal' | 'comfortable'` (type `FileUploadDensity`), reflected. Default `normal`, like the
  data table.
  - Only the vertical padding changes (the rows of the list and the drop line). Text and controls keep their size.
  - The vertical padding (`densityPadding` in `styles.ts`): rows 0.286em, 0.571em, 1.143em (the data table's
    4px, 8px, 16px at 14px), the drop line 0.571em, 0.857em, 1.429em.
  - A missing or unknown attribute is `normal`, an invalid property throws a `RangeError`. The element puts the value
    on `base` as `data-density`. A change only sets that attribute: the list is not rendered again, and there is no
    `change` event.
- `dropzonePosition`: `'top' | 'bottom'` (type `FileUploadDropzonePosition`), where the dropzone (the line with
  "Browse", the part `dropzone`) is: below the list (`bottom`, the default) or above it; the attribute
  `dropzone-position`, reflected. A missing or invalid attribute is `bottom`, an invalid property throws a
  `RangeError`. On `base` as `data-dropzone-position`; only CSS (the grid's areas, the list's line on the dropzone's
  side), the DOM order and so the Tab order stay. In the explorer: the view "Layout".
- A plain `change` event (like `<input>`, bubbling): it only says that the list changed (see `change` below). The app
  reads the list from the read-only property `items` (`readonly FileItem[]`, not `files`, to avoid confusion with
  `input.files`). The `change` event of the inner `<input>` stays inside the shadow DOM.
- Texts: the provider's adapter, namespace `ui`, keys `fileUpload…` (`fileUploadBrowse`, …).
  - `params` raw numbers (`count`, `percent`), `null` for a text without values; `size` and `types` come formatted (a
    size with its unit chosen by magnitude, a list: MessageFormat 2 cannot format them), in the adapter's locale.
  - A change of the language refreshes every text, accessible name and formatted size; list, uploads and focus stay.
  - Without a provider: the English texts, formatted in `en-US`.
- Icons: the SVGs of the Tabler icons, copied into `icons.ts` (with the MIT license notice), no icon dependency. The
  drop area shows Tabler's `upload` (a tray with an arrow up), with a thinner stroke (1.5).
- Controls: the package's buttons (`ButtonElement`, an internal tag `internal-file-upload-button-<n>`): "Browse",
  "Clear", "Upload all" (`secondary`), a row's actions (`subtle`, square, an icon). The preview (a thumbnail) and the
  close button of its dialog are native `<button>`s, the progress a native `<progress>`. Icon buttons keep their
  `aria-label` and get our own small tooltip: a `popover="manual"` element with `role="tooltip"`, shown on hover and
  on keyboard focus, placed with CSS anchor positioning. Where anchor positioning is missing, the tooltip is not shown
  (the buttons keep their `aria-label`). No `title`.

## Requirements (drafted by Claude, not discussed yet)

These are the first proposals behind the element. Each one can be changed.

- Adding files:
  - A "Browse" button (which opens the file dialog) and drag and drop. The whole element is the drop target (also the
    list). While files are dragged over it, `data-dragging` is set on `base` and the whole element is highlighted.
  - One layout (`fontSize` scales it): a table with one line per file (thumbnail, name, size, progress bar, status,
    actions; the columns of all rows line up via subgrid), and below it (or above it, `dropzonePosition`) one line (the dropzone) with a small arrow, the
    prompt, "Browse", the hints (right) and "Upload all". Empty, only that line is shown, about as high as an input.
    - Narrow (the element itself narrower than 60em, a container query): two lines per file. The first one with the
      thumbnail, the name, the size and the buttons, the second one with the progress bar (filling the line) and the
      status. The columns still line up. The breakpoint is fixed: `styles` can only add rules for a wider one (the
      container is named `file-upload`), not switch ours off.
    - Because of the container query, the element takes its width from outside (as a block it fills its parent; as a
      flex or grid item it needs a width or has to grow).
    - Never lower than the empty element (the dropzone only, `emptyHeight` of `styles.ts` per density, the
      `min-height` of `:host`): a height limit that leaves less (a flex item
      that shrinks) only takes the list's room, the dropzone stays inside the frame.
    - Height: as high as its content, unless the element has a height limit (e.g. `max-height`, or a height as a flex
      item). Then the list scrolls (`overflow: auto`; `overscroll-behavior: none`: no bounce at its
      ends, and the page does not scroll on) and the line below it (drop area, "Clear", "Upload all") stays
      visible: the element is a flex column (label, frame), the frame's list row is `minmax(0, auto)`.
  - `multiple` (default `false`). Without it, the file input takes one file, and a newly added file replaces the current
    one: its upload is aborted and it disappears from the list.
  - The same file can be chosen again (the input is reset after each choice).
  - Folders, paste and a separate camera input are not part of it for now.
- Validation, per file, when it is added. The first failing check wins:
  1. `accept`: like the `accept` attribute of a file input: a comma-separated list of extensions (`.pdf`), MIME types
     (`application/pdf`) and wildcards (`image/*`). Extensions are compared without regard to case. Empty or missing
     accepts everything. The same string is given to the file input.
  2. `maxFileSize` in bytes.
  3. `maxFiles`: the number of files in the list that are not rejected. A rejected file does not count, and removing a
     file gives its place back.
  - A rejected file is not dropped silently: it is shown in the list with its reason (`Rejection`: `type`, `size`,
    `count`), it is never uploaded, and it can only be removed.
  - The limits are shown as hints in the drop area (only those that are set).
  - There is no minimum size.
- The list: every added file is a row with a preview or a status icon, the name (with an ellipsis), the size, a status
  text and the actions. "Upload all" is shown next to the drop area when needed.
  - Status icon (decorative, the status text says the same): a spinner while `uploading` (it stands still with
    `prefers-reduced-motion`), a checkmark in the success color when `done`, a warning sign in `dangerColor` on `error` and
    `rejected`, else a file icon.
  - `FileItem`: `id` (stable per added file), `file`, `status`, `progress` (0 to 1), and `rejection` or `error` when
    they apply.
  - Status: `ready` (added, waits for the user, only with `manualUpload`), `queued` (waits for a free slot),
    `uploading`, `done`, `error`, `aborted` (canceled by the user) and `rejected`.
  - Actions per status (icon buttons with a tooltip and an `aria-label`; upload is a play triangle, stop a square, retry
    two round arrows, cancel and remove the same X):
    - `ready`: upload, remove. `queued`: cancel. `uploading`: stop. `error`, `aborted`: retry, remove. `done`,
      `rejected`: remove.
    - Stop does the same as cancel (the file becomes `aborted`); it only has its own icon and label for a running
      upload.
    - The buttons are right-aligned, so remove (always the last one) lines up in every row.
    - Retry starts the upload again with a new signal and progress 0.
  - Text buttons ("Browse", "Clear", "Upload all", decided): the package's `secondary` buttons, none in the accent:
    the element is a form field, not the page's main action. "Upload all" keeps its icon and its place at the end. An app that wants a prominent button styles it with
    `::part()`.
  - "Clear" (decided): a text button in the drop line, next to "Upload all" (before it). Shown while the list has at least one file. It does the same as a
    form reset: running uploads are aborted, the list is emptied, `change` is fired. No confirmation. The focus then
    moves to "Browse". Text `clear` ("Clear"), part `clear-button`.
  - Only an uploading file shows a progress bar (a native `progress` named after the file) and the percent in the status
    text.
- Uploading:
  - By default, files are queued when they are added. With `manualUpload` they are `ready`, each row has an upload
    button, and an "Upload all" button appears while at least one file is `ready`.
  - `maxParallel` (default 3): at most so many uploads run at a time. The others are `queued` ("Waiting") and start as
    soon as a place is free, in the order of the list.
  - A rejected promise sets `error` (the reason is in `FileItem.error`). A function that throws synchronously counts the
    same. Nothing is logged: the app knows its errors.
  - Canceling, removing and replacing abort the signal and mark the file as outdated: everything the upload reports
    afterwards (progress, resolve, reject) is ignored, also the `AbortError` it typically rejects with.
  - Removing the element from the page aborts all running uploads and marks the running and waiting files as
    `aborted`. Moving it (removed and added again in the same task) keeps them running.
  - Without an upload function (`upload` not set yet) the files wait as `queued` and start as soon as it is set.
  - `onProgress` values are clamped to 0 to 1.
- `remove-done` (`removeDone`, decided): for an app that shows the uploaded files elsewhere (e.g. the attachment
  manager's table below its dropzone). A `done` file stays 2 s (`REMOVE_DONE_DELAY`), then fades out (`data-leaving`
  on its row, opacity in 300 ms, `LEAVE_TIME`; at once with `prefers-reduced-motion`) and leaves the list like a click
  on its remove button (`change`, the focus as for a removed row, its form value goes). `error`, `aborted` and
  `rejected` files stay (the user retries or removes them). Only while on the page; switched off, the waiting ones
  stay. The element's own timers (no store option: the store has no time). Explorer: the view "Layout".
- `change` event: fired whenever anything in the list changes (also progress), and not on connect or when only an option
  changes. The app reads `items`, e.g. to enable a "Save" button once every file is `done`.
  - There is no settable file list for now.
- `previews` (default `false`): a thumbnail of image files (an object URL, released when the row goes away or the
  element is removed from the page). Other files show the status icon.
  - On a preview, `uploading`, `done`, `error` and `rejected` show as a small badge in its bottom right corner:
    - `uploading`: a dot in the accent with a ring that grows and fades (it stands still with
      `prefers-reduced-motion`).
    - The others: a circle in the success or the danger color with a checkmark or warning mark (white, dark in a dark scheme).
    - Decorative, like the status icon.
  - A preview is a button ("Show preview", with the tooltip) that opens the image large in a modal `<dialog>` (at most
    90% of the screen, `aria-label` is the file name) with a close button (the X, "Close preview", flush in the top
    corner of the dialog, without a gap). It closes with Escape, the close button and a click next to the image; the focus goes back to the thumbnail. It
    also closes when the preview goes away (row removed, `previews` off, element removed from the page) and on
    `disabled`. No part for now.
    - Opening and closing are animated (0.3s): the dialog fades in and grows from 95%, the backdrop fades in, and back
      when it closes. Opening is CSS only (`@starting-style`). Closing by the user (Escape, the close button, a click
      next to the image) sets `data-closing`, which plays the transition backwards, and closes the dialog when its
      animations have finished; this works in every browser. Closes the user did not ask for are instant. No
      animation with `prefers-reduced-motion`.
- `disabled`: the whole component is `inert`, and dropped files are ignored.
- Texts (the package's, see "Design decisions"): every visible text and every
  accessible name. Sizes are formatted with `Intl` (unit style, `1 kB = 1024 bytes`) in the adapter's locale. There is
  no plural handling in the defaults: they are worded so that they do not need it.
- Accessibility: the list is a `ul` with an accessible name, the progress bar has one, and everything works with the
  keyboard (the "Browse" button is the way to add files without a mouse).
  - Label (decided): as flexible as reasonable, both ways work.
    - Labelable from outside, like an input: `<label for>`, a wrapping `<label>`, `aria-label`, `aria-labelledby`. The
      element is a group (`ElementInternals.role`), which the label names. A click on a `<label>` of the element
      focuses "Browse" (not the file dialog). Read-only `labels`, like `<input>`.
    - Its own label, optional: the `label` attribute (reflected to `label`) or the `label` slot, shown above the
      element (part `label`) only when set. Its text names the group (the slot's content is watched). A click on it
      focuses "Browse". For apps without their own fields; apps with a design system label the element themselves.
    - The React and Vue components' `label` is a text (the attribute).
    - Error (decided): the `error` attribute (reflected to `error`) or the
      `error` slot, shown below the frame (part `error`, `role="alert"`, the danger color; the frame gets the danger color
      too, `data-invalid` on `base`) and `aria-invalid` on the element. Like every field's `error` (the package's `AGENTS.md`,
      "The error of the app's form"): the element's first error, a custom error, before `setCustomValidity()`'s,
      until the app empties it. The React and Vue components'
      `error` is a text (the attribute).
    - The element's own validity is shown the same way, in place of the browser's bubble: on the `invalid` event (a form
      submit, `reportValidity()`) it cancels the event (no native bubble) and shows its `validationMessage` as the
      error, until it is valid again. The app's `error` wins over it. The focus is not moved (the text is always
      visible), like any control whose app handles `invalid` itself.
    - Description: not now. Later with the same pattern (attribute, slot, part), without breaking anything.
  - Tooltips show on hover after 500ms (leaving before shows none) and at once on keyboard focus (`:focus-visible`,
    so not after a click or when the focus comes back from the preview dialog), and hide on blur, on leaving and on
    Escape.
  - When the buttons of a focused row change (e.g. "Cancel" becomes "Retry" and "Remove"), the focus moves to the
    first new button. When a focused row is removed, the focus moves to the row that took its place, else the one
    before, else "Browse".
- Not in the first version: chunking, folder upload, paste, removing a file on the server, preloaded files, a controlled
  file list, image resizing, other UI libraries.

## Open

- A large layout (a big drop area above the list), later and only on request: `layout: 'compact' | 'large'` (default
  `'compact'`, so adding it is not breaking). `layout` is the structure; the spacing is `density` (decided, see above).
- Everything above under "Requirements" is a proposal.

## TODO

- Decide the contract for `styles` (the extra CSS in the shadow root): which selectors an app may rely on. Proposal so
  far: only the parts (`[part~='…']`), the documented state attributes (`data-status` on rows, `data-dragging` and
  `inert` on `base`) and `:host(…)` with our attributes are stable; class names and DOM structure stay internal. Then
  also change the explorer's `styles` to use a part.
- Form association (`ElementInternals`, decided): the element becomes a form control.
  - Value (decided): for each `done` file, the string its upload resolved with (e.g. a server id), one `FormData` entry
    per file under the element's `name`. A file that resolves without a value adds nothing. The value always mirrors
    the current list: a removed file is no longer in it (it stays on the server; the server treats uploads as temporary
    and keeps only the ids that arrive with the form).
  - Validity (decided): the element is invalid (the form cannot be submitted) when
    - a file is `error` or `aborted` (the user retries or removes it),
    - a file is `ready`, `queued` or `uploading` (its value is not known yet),
    - `required` (new boolean attribute, default `false`) is set and no file is `done`.
    - Flags: `badInput` for failed and unfinished files, `valueMissing` for `required` (`customError` stays for
      `setCustomValidity`, whose message wins). `reportValidity()` shows the message in the error area (part `error`, see Label), not in a browser bubble.
    - Rejected files do not make it invalid. One message (a new text), the first failing check in this order wins:
      `validationFailed` ("Retry or remove the files that failed."), `validationPending` ("Wait until all uploads are
      finished."), `validationRequired` ("Please add a file.").
  - Reset (decided): `form.reset()` aborts all running uploads and removes every file (like an emptied file input),
    and fires `change`.
  - Fieldset (decided): like native inputs. The element is disabled when `disabled` is set or an ancestor `<fieldset>`
    is disabled (`formDisabledCallback`), with the same behavior as `disabled`. The `disabled` property reflects only
    our own attribute. A disabled element is neither submitted nor validated.
  - Members (decided): the native set, with the names of `<input>`: `name` and `required` (attributes reflected to
    properties), read-only `form`, `validity`, `validationMessage`, `willValidate`, and `checkValidity()`,
    `reportValidity()`, `setCustomValidity()`. `name` is `''` when missing, like `<input>`; without a name,
    nothing is submitted.
  - Result (decided): `FileItem.result?: string`, set when the file is `done` and its upload resolved with a string.
    Retry clears it.
