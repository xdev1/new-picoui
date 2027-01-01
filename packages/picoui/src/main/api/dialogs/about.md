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
  (questions), `prompt` (one text; see "The prompt" below), `form` and `formAttempts` (its content in a `<form>`; the
  answer's `data` a `FormDialogData`; `validate`, `nativeValidation`, `disableInvalidConfirm`; see "The form dialogs"
  below), `progress` (`update`, `signal`, `using`), `scope()` (several dialogs on one modal surface), `abortAll()`. A
  dialog never rejects: canceled and aborted are answers.
- A question the user must answer (`answerRequired: true` of a decide dialog): no Cancel, no close button, and Escape
  does nothing. Its answer is canceled only by an abort (`abort()`, a signal, a disposed scope). TypeScript refuses a
  text for Cancel there (`buttons.cancel`). Only `decide`: a confirm dialog's Cancel is its "no".
- The prompt: a form dialog with a text field of this package (`internal-dialogs-text-field-<n>`), as wide as the
  dialog, focused; `label`, `value`, `placeholder`, `required`, `maxLength`; the answer's `value` the text. Other
  fields or a check of the text: `form`.
  - `selection: [start, end]`: what of the text is selected when the dialog opens, two positions between its
    characters, as for an input's `setSelectionRange()` (`[0, 6]`: "report" of "report.pdf"; `[8, 8]`: nothing, the
    caret there). Without it, all of the text. Past the text's end: its end. Anything but two whole numbers of at
    least 0, the first not after the second, throws a `RangeError`.
    - Selected once, when the dialog gives the field the focus; not again after a refused `process`: the user goes on
      where they were.
  - `process` and `errorText`, as a form's (below): the prompt stays open until its work is done. Its attempt is a
    `PromptAttempt`: `value` (the text), `signal`, `accept(value?)`, `reject(note?)`, `ask()`, `askDiscard()`. No
    loop of its own: a prompt that needs one is a form.
- The form dialogs, two methods by what the caller does with the dialog:
  - `form` is awaited. It closes with the first valid submit; with `process` it stays open, its button spinning,
    until that is done. Its handle has nothing to loop over.
    ```ts
    const answer = await dialogs.form({
      title: 'New customer',
      content,
      process: ({ data }) => save(data),
      errorText: 'The customer could not be saved.',
    });

    if (!answer.canceled) {
      open(answer.result); // what `save()` gave
    }
    ```
  - `formAttempts` is looped over (`for await`): each valid submit is an attempt (`FormAttempt`) the loop answers,
    `accept()` (the dialog closes as confirmed) or `reject(note?)` (it stays open, with the note); `ask()` and
    `askDiscard()` ask in the dialog first. With `guardClose` the loop also gets the requests to close
    (`FormCloseAttempt`). The handle is awaited after the loop, for the answer.
  - `process` is the loop's short form and nothing else: it gets the loop's `FormAttempt`, so it has no words of its
    own. Done, the attempt is accepted; thrown or rejected, it is refused with the note of `errorText`.
    - What it returns (or resolves with) is the answer's `result`, typed by it; `undefined` without `process`. Of a
      dialog with "Create another": the result of the submit that closed it.
    - `attempt.reject(note)` in it refuses at once, with that note; an error thrown after it is reported, not shown.
    - `attempt.accept(data)` in it only names the data of the answer: the dialog still closes when `process` is
      done, so the answer always has its result.
  - `errorText`: a text, or a function that makes it from the error; without it the text `dialogSubmitFailed`. An error
    that no function got is reported (`reportError()`); a function decides itself about an error it does not know.
  - `createAnother`: with `process` or in `formAttempts`, as the next record needs someone who takes its submit.
  - `confirmDiscard` (`false` by default): a request to close a form the user changed asks first ("Discard your
    changes?", the dialogs' discard question); an unchanged one closes at once.
    - Changed: the form's values are others than before the user's first key or press in the dialog, so what a
      framework renders and what the app loads into the fields is no change, and a text typed and taken back is
      none either. A change the values do not show (a field without a `name`) counts, and cannot be taken back.
    - The next record of "Create another" starts anew.
    - Not in a prompt, and not beside `guardClose`: there the loop decides about closing.
  - TypeScript refuses what has no effect: a loop over `form()`, `guardClose` in `form`, `createAnother` and
    `errorText` without `process`, `process` in `formAttempts`, `confirmDiscard` beside `guardClose`.
  - The first answer of an attempt counts. A loop that is left while its dialog is open (`break`, an error thrown in
    it) aborts the dialog: nobody would answer it any more.
  - A request to close (Cancel, Escape, the close button) while a submit is not answered yet does not close the
    dialog: it aborts the attempt's `signal` (which the app passes on to its save), Cancel spins, and the dialog waits
    for the attempt's answer. So the answer never says "canceled" about a record that was saved.
    - `accept()`: the dialog closes as confirmed, also with "Create another" checked.
    - `reject()`: the close goes on as any other (with `guardClose` as the loop's next attempt); no note is shown.
    - An error `process` throws after the signal was aborted is neither shown nor reported.
    - A second request meanwhile does nothing. An abort (`abort()`, a signal, a disposed scope) closes at once.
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
  hands the element, internal), `form-data.ts` (`FormDialogData`), `form-changes.ts` (`watchFormChanges`: whether
  the user changed a form, for `confirmDiscard`), `prompt-field.ts` (the prompt's text field and its selection),
  `texts.ts`, `dom.ts`. The API types:
  `src/main/api/dialogs/` (`dialog.ts`, `content.ts`, `form-dialog-data.ts`: `FormDialogData` declared, which the
  class of `form-data.ts` implements); `DialogSurface` and `DialogWidth` are in the dialog element's declaration.
- Its code keeps the long comments of where it comes from: they explain the timing of the animations, the focus and
  the form flow.
- Tests: `src/test/components/dialogs/` in the browser (`*.browser.test.ts`: a modal `<dialog>`, the animations, the
  form's validity), `form-data.test.ts` in jsdom. Explorer: the page "Dialogs" (`src/explorer/components/dialogs/dialogs.md`,
  see "Pages written in Markdown"; its made-up server `server.ts`).
