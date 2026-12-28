# The dialogs

Dialogs as promises of their answers: `new DialogsController(host?)`, in this package's theme, texts
and elements, built on the dialog element (`<ui-dialog>`, see "The dialog").

- Use:
  ```ts
  const dialogs = new DialogsController(this); // in an element; anywhere else without `this`

  const answer = await dialogs.confirm({ critical: true, content: 'Delete the project?', buttons: { confirm: 'Delete' } });

  if (!answer.canceled) { … }
  ```
- The controller (`DialogsController`): `info`, `success`, `warn`, `error` (messages), `confirm`, `decide`
  (questions), `prompt` (one text: a form dialog with a text field of this package, `internal-dialogs-text-field-<n>`,
  as wide as the dialog, focused and its text selected; `label`, `value`, `placeholder`, `required`, `maxLength`; the answer's `value` the
  text; other fields or a check of the text: `form`), `form` (its content in a `<form>`; the answer's `data` a `FormDialogData`; `for await` its handle to
  accept or reject each submit, `reject(message)` keeps it open with a note, `reject()` without one; `ask()`, `askDiscard()`, `guardClose`,
  `createAnother`, `validate`, `disableInvalidConfirm`), `progress` (`update`, `signal`, `using`), `scope()` (several
  dialogs on one modal surface), `abortAll()`. A dialog never rejects: canceled and aborted are answers.
- A class, made with `new`, like Lit's reactive controllers: `host` (optional) is the element whose dialogs they
  are. No config: no theme, no adapter, no texts, no place to mount, and no defaults for its dialogs: what a dialog
  is like is said per dialog (`icon`: the built-in one of its type by default, which messages and questions have,
  forms and progress dialogs not; `false` for none; a form's `nativeValidation` and `disableInvalidConfirm`). An app with its own defaults wraps the methods.
- "Don't ask again" (`dontAskAgain: true` of a message, confirm or decide dialog; not a critical one's): a checkbox
  in the footer ("Don't show again" for a message), and the answer says whether the user checked it
  (`dontAskAgain`, `false` without the checkbox; Cancel is no answer). Nothing is kept here: the app keeps it with
  the user's settings and does not open the dialog the next time. No store, no key.
- The theme and the texts are the provider's the dialog is mounted in, like every element here: the dialog element
  asks it (`UiConfigLink`), and follows its changes in place (the stylesheet, the dialog on screen rendered
  again; its content and what is typed stay).
  - Mounted in the provider the host is in (`overlayTargetOf()` of `shared/ui-context.ts`: the context protocol's
    request from the host, so across shadow roots and through a framework's assigned provider; the host itself when
    it is one), else in the page's provider (the first provider element in the document that is in no other and is
    not hidden), else in `document.body` (English, the default theme). Read each time a scope's first dialog opens,
    so a moved host takes its new provider.
  - A host with `addController()` (Lit's `ReactiveControllerHost`) gets a controller: its disconnect aborts the open
    dialogs (`abortAll()`), so no caller waits for a dialog of a part of the page that is gone. Our elements have no
    such method on the element.
  - Internal: a framework's `AppRoot` and the data table mount theirs in a place of their own
    (`createDialogsController({ mountTarget })`, no entry exports it).
  - The look from the package's theme (`Theme`), no tokens of its own: the surface `backgroundColor` with
    `popupBorderRadius` and the text color, the note and the details on the theme's colors, the progress bar and the
    spinner in the accent. The widths are fixed (`30em`, `48em`, `56em`). A dialog with details is at least `28em` wide (else `22em`; a form dialog `26em`), and none wider than the window less `4em`: on a phone a dialog fits. A progress dialog is at least `26em` wide, and its
    status has its line also while empty (no growing with the first status).
  - The texts: the keys `dialog…` of the namespace `ui` (`dialogButtonOk`, `dialogTitleConfirm`,
    `dialogLabelClose`, …).
- The dialog itself is `internal-dialogs-dialog-<n>`, which holds a dialog element in its shadow root
  (`internal-dialogs-shell-<n>`) and forwards its parts into the element's slots (its title into `heading`, its
  content's parts into the body, its footer into `footer`): the element has the surface, the animations, the
  focus, the scroll lock, the close and the maximize button; the controller's element the rest (the buttons by
  kind, the form's flow, the question, the spinners). A part without content is taken out of the element, so it
  leaves no room.
- While a submit runs (its button spins) the content is inert, which takes the focus from a field. Afterwards the focus
  goes back to where it was, only if nothing else has it: a field the app focused meanwhile (the one to
  change) and Cancel keep it.
- Its controls are this package's elements under internal tags (`internal-dialogs-button-<n>`,
  `internal-dialogs-checkbox-<n>`): the action buttons (`primary`,
  `secondary`; an own button also `link`, a tertiary action; `danger` for a critical dialog's and a warning's or an
  error's primary button, and for an own one that says so: outlined beside the primary), the footer's checkbox ("Don't ask again", "Create another"). The dialog adds only a button's spinner (`data-loading`)
  and, for an invalid form's Confirm, `aria-disabled`.
- Cancel has the same look (`secondary`) and place in every dialog, however many buttons are beside it: one pattern the
  user knows. In a crowded footer an app makes its own button a link (`variant: 'link'`, also with `danger`).
- The footer's line: the checkbox at its start, then the link buttons, the other buttons at its end (Cancel, the
  own ones, No, the primary one last). So a tertiary action never stands between the answers.
  A link button has the other buttons' padding (their height, room to click) and their focus ring, but not their least width.
  Between the link buttons and the others at least `2em` (the buttons' own gap is `0.4em`); a dialog with a link
  button is at most `29em` wide (else `26em`), so four buttons fit with it.
- No replacing of its parts (no render overrides) and no wrapper around the content: an app styles through the
  provider's theme, and puts what it wants into the content.
- Content (`DialogContent`: a string or a node; `title`, `subtitle`, `headerActions`, `icon`, `intro`, `content`,
  `outro`, `details`): rendered into the dialog element's light DOM, a wrapper per slot, so the app's CSS reaches it and its
  fields belong to the dialog's `<form>` (form association does not cross a shadow root). The same node again is left
  alone (`update()` keeps what the user typed).
- A drawer's content is at least as high as the body's free room (like a maximized dialog's), so it can put a
  row of its own at the bottom, above the buttons; longer content scrolls the body.
- A drawer's buttons have as much room below them as its title has above it (`1.25em`): the drawer ends at the
  window's edge.
- The header's own buttons (close, maximize): this package's subtle button as it is, with only its icon (as wide
  as high, the buttons' radius), so they look like an app's subtle buttons beside them (`headerActions`).
  Between the two, while both are there, a short vertical line.
- `headerActions`: the app's own controls at the end of the header, before the close button (small secondary
  actions of the content: clear, refresh, help), in a row; any dialog type, also by `update()`. No room without
  any, and not shown while the dialog asks a question (like the close button). Tested in
  `options.browser.test.ts`; the explorer's "Header actions".
- Layout of `src/main/components/dialogs/`: `controller/` (the controller, the buttons of each kind, the form's
  flow and its attempts), `element/` (the controller's dialog element with its stylesheet and icons; `mount.ts`: a
  scope's element in the page), `renderer.ts` (a spec into the element), `spec.ts` and `view.ts` (what the controller
  hands the element, internal), `form-data.ts` (`FormDialogData`), `texts.ts`, `dom.ts`. The API types:
  `src/main/api/dialogs/` (`dialog.ts`, `content.ts`, `form-dialog-data.ts`: `FormDialogData` declared, which the
  class of `form-data.ts` implements); `DialogSurface` and `DialogWidth` are in the dialog element's declaration.
- Its code keeps the long comments of where it comes from: they explain the timing of the animations, the focus and
  the form flow.
- Tests: `src/test/components/dialogs/` in the browser (`*.browser.test.ts`: a modal `<dialog>`, the animations, the
  form's validity), `form-data.test.ts` in jsdom. Explorer: the page "Dialogs" (`src/explorer/components/dialogs/dialogs.md`,
  see "Pages written in Markdown"; its made-up server `server.ts`).
