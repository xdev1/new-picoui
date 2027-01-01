// -------------------------------------------------------------------
// # The dialog vocabulary
//
// The controller call surface (DialogsController) plus the
// per-dialog config and result types.
// -------------------------------------------------------------------

import type { OptionalValues } from '../common/optional-values.js';
import type { DialogSurface, DialogWidth } from '../elements/dialog/dialog-element.js';
import type { DialogContent } from './content.js';
import type { FormDialogData } from './form-dialog-data.js';

export type {
  ButtonRole,
  ConfirmDialogConfig,
  ConfirmDialogResult,
  DecideDialogConfig,
  DecideDialogResult,
  DialogAborted,
  DialogAnswered,
  DialogButton,
  DialogButtons,
  DialogButtonVariant,
  DialogConfig,
  DialogDismissed,
  DialogDontAskAgainConfig,
  DialogHandle,
  DialogQuestionAnswered,
  DialogScope,
  DialogsController,
  DialogType,
  DialogViewConfig,
  FormAskConfig,
  FormAskResult,
  FormAttempt,
  FormAttemptOf,
  FormAttemptsConfig,
  FormAttemptsHandle,
  FormCloseAttempt,
  FormDialogAnswered,
  FormDialogConfig,
  FormDialogResult,
  FormProcessConfig,
  MessageDialogResult,
  ProgressDialogConfig,
  ProgressDialogHandle,
  ProgressDialogViewConfig,
  PromptAttempt,
  PromptDialogAnswered,
  PromptDialogConfig,
  PromptDialogResult,
  PromptProcessConfig,
};

type DialogType =
  | 'info'
  | 'success'
  | 'warn'
  | 'error'
  | 'confirm'
  | 'decide'
  | 'form'
  | 'progress';

/**
 * A footer button's look. `"primary"` is only the built-in confirm or OK button.
 */
type DialogButtonVariant = 'primary' | 'secondary' | 'link';

/**
 * A button of a dialog's own (see {@link DialogButtons}). Like the built-in ones it ends
 * the dialog: the result's `action` is its key.
 */
interface DialogButton {
  text: string;
  /** Default `"secondary"`. `"link"`: text only, e.g. "Not now". */
  variant?: Exclude<DialogButtonVariant, 'primary'>;
  /** Whether it destroys something ("Delete", "Discard"): in the danger color. */
  danger?: boolean;
  /**
   * Form dialogs only. Default `true`: it submits like the confirm button (native
   * validation, {@link FormDialogConfig.validate}). `false` skips that; the result carries the
   * form's data either way. A form that confirms itself (`<DialogForm confirm>`) is not run
   * for a button of its own: the caller handles it from the result.
   */
  validate?: boolean;
}

/**
 * Every button of a dialog's footer, by key:
 *
 * ```ts
 * buttons: {
 *   confirm: "Publish",                             // a built-in button: its text
 *   draft: "Save draft",                            // any other key: a button of its own
 *   delete: { text: "Delete", danger: true },
 * }
 * ```
 *
 * - A key of the dialog's built-in buttons (`R`: `ok`, or `confirm`, `cancel` and in
 *   `decide` `decline`) changes that button's text. The other roles are not allowed.
 * - Any other key adds a button, a text or a {@link DialogButton}; the key is the
 *   result's `action` (typed: `"confirm" | "draft" | "delete"`). Enter never triggers one.
 * - The order, left to right: Cancel, the buttons of its own in the order of their keys,
 *   then the built-in answers (No, and the primary button last).
 * - The set of buttons is fixed when the dialog opens; `update()` may change any text.
 */
type DialogButtons<R extends ButtonRole, A extends string> =
  & { [K in R]?: string }
  & { [K in Exclude<ButtonRole, R>]?: never }
  & { [K in A]: K extends R ? string : K extends ButtonRole ? never : string | DialogButton };

/**
 * Which built-in button this is: also its key in {@link DialogButtons}. A decide dialog's
 * Yes/No are `confirm` and `decline` with different default text, not roles of their own:
 * the four values here are exactly the outcomes a click on a built-in button can produce.
 */
type ButtonRole = 'ok' | 'confirm' | 'decline' | 'cancel';

/** The "Don't ask again" of a message, confirm or decide dialog (not of a critical one). */
interface DialogDontAskAgainConfig {
  /**
   * A checkbox in the footer: "Don't ask again" (confirm, decide) or "Don't show again" (the
   * messages). The answer says whether the user checked it
   * ({@link DialogQuestionAnswered.dontAskAgain}); the app keeps that where it keeps the user's
   * settings, and does not open the dialog the next time:
   *
   * ```ts
   * if (!settings.skipArchiveQuestion) {
   *   const answer = await dialogs.confirm({ content: 'Archive?', dontAskAgain: true });
   *
   *   if (answer.canceled) return;
   *   settings.skipArchiveQuestion = answer.dontAskAgain;
   * }
   * ```
   *
   * Ignored in a critical dialog (`critical` may be computed, so no type error): a
   * destructive action always asks. Not in forms and progress dialogs.
   *
   * Behavioural, so it is not part of {@link DialogViewConfig}: fixed once the dialog is open.
   */
  dontAskAgain?: boolean;
}

/**
 * Everything a dialog paints. Valid when it opens *and* on every later update, which is
 * the point of the split: an open dialog can be re-rendered from these fields alone.
 *
 * Behavioural options live one level down, in {@link DialogConfig} and below, so
 * "what may change while open" is expressed by inheritance rather than by subtracting
 * names. Add a behavioural field there and it is excluded from updates automatically —
 * there is no list to keep in sync.
 */
interface DialogViewConfig {
  title?: DialogContent;
  subtitle?: DialogContent;
  /**
   * The app's own controls at the end of the header, before the close button: small secondary
   * actions of the content (clear, refresh, help). Hidden while the dialog asks a question.
   */
  headerActions?: DialogContent;
  /**
   * Header icon. `true` shows the built-in icon for this dialog type (messages and questions
   * have one, forms and progress dialogs none), `false` hides it, content supplies a custom
   * icon. Default `true`.
   */
  icon?: Node | boolean;
  intro?: DialogContent;
  content?: DialogContent;
  outro?: DialogContent;
  /**
   * More about the message, collapsed below it: an error's stack trace or server answer,
   * the files a warning skipped, the items a confirm deletes. A "Details" toggle opens it;
   * every dialog starts with it closed. Not in form dialogs (their content is the form;
   * ignored there, also in `update()`).
   */
  details?: DialogContent;
  /** Caller-supplied CSS, scoped per-instance by the core. */
  styles?: string;
  /**
   * The texts of the buttons, by key (see {@link DialogButtons}). In an `update()`, only
   * the keys given change.
   */
  buttons?: Readonly<Record<string, string>>;
}

/**
 * A dialog's view plus the wiring that is fixed for its lifetime. Everything added here
 * (rather than to {@link DialogViewConfig}) is settable only when the dialog opens.
 */
interface DialogConfig<A extends string = never, R extends ButtonRole = 'ok'>
  extends Omit<DialogViewConfig, 'buttons'>
{
  /** Every button of the footer, by key (see {@link DialogButtons}). */
  buttons?: DialogButtons<R, A>;
  /**
   * Where the dialog is shown. Default `"dialog"`, the centered box. `"drawer"` is a
   * full-height panel sliding in from the inline-end edge, for content too wide or too
   * tall for a centered dialog: details, a long form. Still a modal `<dialog>`, so focus
   * trapping, the inert background and Escape behave identically, and every dialog type
   * works on it (an info drawer has just "OK", a form drawer "OK" and "Cancel").
   *
   * Behavioural, so it is not part of {@link DialogViewConfig}: fixed once the dialog is
   * open.
   */
  surface?: DialogSurface;
  /**
   * The width of the dialog or drawer (see {@link DialogWidth}). Default `"default"`. With
   * a named width (and in every drawer), content that needs more room (a `min-width`, a
   * wide table) still widens it, up to the viewport: it is as wide as its content's
   * narrowest layout (`min-content`), at least this width. A centered dialog of a named
   * width is also centered vertically (the default one is anchored near the top).
   *
   * Behavioural like `surface`: fixed once the dialog is open.
   */
  width?: DialogWidth;
  /**
   * Whether the dialog has a Maximize button, before its close button. Default `false`.
   * Maximized, the dialog or drawer fills the whole viewport (no margin, no rounding; the
   * header and the buttons stay, the body scrolls), and the button becomes Restore, which
   * brings back its size. Every dialog starts unmaximized, also the next one of a scope.
   *
   * While maximized, the dialog element has the attribute `data-maximized`, and the
   * element that holds the content is as high as the body's free room. The element is an
   * ancestor of the content in the light DOM, so a page's CSS can let content fill the
   * height then (e.g. `[data-maximized] .editor { height: 100%; }`).
   *
   * Behavioural like `surface`: fixed once the dialog is open.
   */
  maximizable?: boolean;
  /**
   * Abort this dialog. When the signal aborts, the dialog closes immediately and the
   * call resolves `{ canceled: true, aborted: true }`. Combined with any scope-level
   * signal passed to `scope()`.
   *
   * Behavioural, so it is not part of {@link DialogViewConfig}: the listener is attached
   * when the dialog opens, and swapping the signal later would silently detach it.
   */
  abortSignal?: AbortSignal;
}

/** The config of the dialogs that confirm something: `confirm`, `decide` and `form`. */
interface ConfirmDialogConfig<
  A extends string = never,
  R extends ButtonRole = 'confirm' | 'cancel',
> extends DialogConfig<A, R> {
  /**
   * For a destructive action (e.g. "Delete"). Default `false`. The confirming button is in
   * the danger style, the icon in the danger color, and Enter triggers no button, so it
   * cannot be confirmed by accident.
   *
   * Behavioural, so it is not part of {@link DialogViewConfig}: fixed once the dialog is open.
   */
  critical?: boolean;
}

/** The config of {@link DialogMethods.decide}: a question with two answers, Yes and No. */
interface DecideDialogConfig<A extends string = never>
  extends ConfirmDialogConfig<A, 'confirm' | 'decline' | 'cancel'>, DialogDontAskAgainConfig
{
  /**
   * Whether the user must answer. Default `false`: Cancel, the close button and Escape leave the
   * question open. With `true` the dialog has none of them, and Escape does nothing: it ends only
   * with Yes, No or a button of its own (or by an abort). For a question with no third way, whose
   * answers are both safe:
   *
   * ```ts
   * const answer = await dialogs.decide({
   *   content: "Mia changed this record too. Keep your version?",
   *   buttons: { confirm: "Keep mine", decline: "Take theirs" },
   *   answerRequired: true,
   * });
   * ```
   *
   * Typed: with `answerRequired: true` the answer is never a {@link DialogDismissed}, and
   * `buttons` has no `cancel`.
   *
   * Behavioural, so it is not part of {@link DialogViewConfig}: fixed once the dialog is open.
   */
  answerRequired?: boolean;
}

// What `answerRequired` means for a decide dialog's types: no text for a Cancel that is not there.
type AnswerRequired<Q extends boolean> =
  & { answerRequired?: Q }
  & ([Q] extends [true] ? { buttons?: { cancel?: never } } : unknown);

/**
 * The config of {@link DialogMethods.prompt}: what a confirming dialog shows around its content
 * (`title`, `intro`, `outro`, `buttons` for the texts of Confirm and Cancel, `width`, …), and its
 * one text field.
 */
interface PromptDialogConfig extends Omit<ConfirmDialogConfig, 'content' | 'details' | 'critical'> {
  /** The field's label. */
  label?: string;
  /** The text the field starts with. */
  value?: string;
  placeholder?: string;
  /** Whether an empty field keeps the dialog open, with the field's message. Default `false`. */
  required?: boolean;
  /** The most characters the user can type. Default: no limit. */
  maxLength?: number;
  /**
   * What of the text is selected when the dialog opens: from `start` to `end`, two positions
   * between its characters, as the input's `setSelectionRange(start, end)` takes them. Default:
   * all of it, so typing replaces it.
   *
   * ```ts
   * selection: [0, 11]; // "report-2026" of "report-2026.pdf": typing keeps the extension
   * selection: [8, 8]; // nothing, the caret after "https://": typing goes on from there
   * ```
   *
   * Whole numbers from 0 on, `start` at most `end` (else a `RangeError`); an `end` behind the
   * text is the text's end.
   */
  selection?: readonly [start: number, end: number];
}

/**
 * The config of {@link DialogMethods.prompt} for a text that is processed while its dialog is
 * open: the prompt's config, and `process`.
 */
interface PromptProcessConfig<R = unknown> extends PromptDialogConfig {
  /**
   * Called with each valid submit, in place of closing the dialog: it does what the text is for
   * (renames, creates). The dialog stays open, its button spinning, until it is done; what it
   * returns is the answer's `result`. As {@link FormProcessConfig.process}, with the text in place
   * of the form's data (see {@link PromptAttempt}).
   *
   * ```ts
   * const answer = await dialogs.prompt({
   *   title: "Rename folder",
   *   label: "Name",
   *   value: folder.name,
   *   process: ({ value, signal }) => renameFolder(folder.id, value, signal),
   * });
   * ```
   */
  process: (attempt: PromptAttempt) => R | Promise<R>;
  /** See {@link FormProcessConfig.errorText}. */
  errorText?: string | ((error: unknown) => string);
}

// What a prompt without `process` must not have: the options that need it.
type WithoutPromptProcess = { [K in Exclude<keyof PromptProcessConfig, keyof PromptDialogConfig>]?: never };

/**
 * What every form dialog takes ({@link DialogMethods.form}, {@link DialogMethods.formAttempts}):
 * a confirming dialog's config, whose `content` is the form's fields, and how the form is
 * validated.
 */
interface FormDialogConfig<A extends string = never> extends Omit<ConfirmDialogConfig<A>, 'details'> {
  /**
   * The caller's check of the form (e.g. a schema). Run when a confirm-type button is
   * clicked, after native constraint validation
   * (`reportValidity()`) passes and before the attempt is submitted. Return `false` to
   * keep the dialog open - unlike {@link FormAttempt.reject}, which is for server-round-trip
   * results, this is for a caller-owned validation library (Zod, Valibot, ...) that native
   * HTML5 constraints can't express.
   *
   * With {@link FormDialogConfig.nativeValidation} set to `false` there is no native pass
   * to clear first, and this is the only verdict on the form.
   *
   * The library has no opinion on how invalid state is shown: the caller's own content
   * renders its own errors, and since content is rendered by your framework (not copied
   * in by the core), re-rendering that subtree is yours to do and safe at any time.
   *
   * It does have one on where to look next. When this turns a click down, focus moves to
   * the form's first control marked `aria-invalid="true"`, so the field that has to change
   * is ready to type in. That needs nothing from this function: it is the attribute a
   * screen reader reads to announce a field as invalid, so a form layer that renders
   * accessible errors is already setting it.
   *
   * If nothing is marked invalid, `[autofocus]` is used instead - the same marker that
   * wins when the dialog opens - which lets a caller point at a field explicitly. With
   * neither, focus stays on the button that was clicked, which is what "press Enter to
   * retry" wants. Note that React's `autoFocus` prop does not produce that attribute: it
   * is applied by calling focus() on mount, so write `autofocus` literally for it to be
   * found.
   *
   * May return a promise - which is what schema libraries with async refinements and
   * form libraries like React Hook Form (whose `trigger()` is async) need. While one is
   * pending:
   *
   * - the clicked button shows its usual spinner, on the usual 150ms delay, because the
   *   click handler is simply still running;
   * - further clicks on validating buttons are dropped, so a second validation cannot
   *   start and a form dialog cannot queue a second attempt;
   * - Cancel, Escape and the close button stay live. A slow check must not trap the
   *   user, so a verdict arriving after the dialog is gone is discarded.
   *
   * A rejected promise counts as invalid - the dialog stays open - and the error is
   * rethrown rather than swallowed, so a broken check surfaces instead of looking
   * like a click that did nothing.
   */
  validate?: (form: HTMLFormElement) => boolean | Promise<boolean>;
  /**
   * Whether the browser validates the form itself. Default `true`: constraint attributes
   * (`required`, `type="email"`, `minLength`, ...) are checked on a confirm click and the
   * first failure is reported in a native bubble, before {@link FormDialogConfig.validate}
   * ever runs.
   *
   * Set `false` to put `novalidate` on the form and hand reporting entirely to your own
   * content. The attributes stay where they are, so assistive technology and mobile
   * keyboards still read them - only the browser's UI steps aside, and one kind of
   * problem then has one presentation instead of two.
   *
   * This is the option to reach for when a schema is the single source of truth. Omitting
   * the attributes is not an equivalent lever: `type="date"` and `type="number"` set
   * `badInput` on a half-typed value no matter what you leave off, so a native bubble can
   * appear in a form that declares no constraints at all.
   *
   * Behavioural, so it is not part of {@link DialogViewConfig}: it is read on each confirm
   * click and reflected on the form element, and is fixed once the dialog is open.
   */
  nativeValidation?: boolean;
  /**
   * Whether the buttons that validate the form (Confirm, own ones with `validate`) look
   * disabled while it is not valid. Default `false`. Only the look (`aria-disabled`): a click still
   * validates and shows what is missing, which a really disabled button cannot (no
   * reason, no focus, skipped by screen readers).
   *
   * Valid is: the browser's constraints (`required`, `type="email"`, …; read without its
   * bubbles, on every input, unless {@link FormDialogConfig.nativeValidation} is off). Not
   * {@link FormDialogConfig.validate}: a check at the click, maybe slow or on the server.
   *
   * Behavioural, so it is not part of {@link DialogViewConfig}: fixed once the dialog is open.
   */
  disableInvalidConfirm?: boolean;
  /**
   * Whether the dialog asks before the user's input is lost. Default `false`: Cancel, Escape
   * and the close button close it at once. With `true`, and with changes, they ask "Discard your
   * changes?" first (the question of {@link FormAttempt.askDiscard}), and the dialog stays open
   * unless the user discards.
   *
   * With changes: the form's values (its `FormData`) are others than before the user's first
   * key or click in the dialog, so what is typed and taken back is no change. A field without a
   * name is not in the form's values: once the user changed one, that counts.
   *
   * An abort (`abort()`, a signal, a disposed scope) never asks. Not beside
   * {@link FormAttemptsConfig.guardClose}, where the loop decides.
   *
   * Behavioural, so it is not part of {@link DialogViewConfig}: fixed once the dialog is open.
   */
  confirmDiscard?: boolean;
}

/**
 * The config of {@link DialogMethods.form} for a form that is processed while its dialog is open:
 * the form dialog's config, and `process`.
 */
interface FormProcessConfig<A extends string = never, R = unknown> extends FormDialogConfig<A> {
  /**
   * Called with each valid submit, in place of closing the dialog: it does what the form is for
   * (saves, sends, imports). The dialog stays open, its button spinning, until the returned promise
   * settles:
   *
   * - Fulfilled: the dialog closes as confirmed; its answer has the form's data, and what
   *   `process` returned as its `result`.
   * - Rejected, or an error thrown: the dialog stays open with everything typed and shows a note
   *   (see {@link FormProcessConfig.errorText}). The user corrects and submits again, or cancels.
   *
   * ```ts
   * const answer = await dialogs.form({
   *   title: "New customer",
   *   content,
   *   process: ({ data }) => createCustomer(data),
   *   errorText: "The customer could not be saved.",
   * });
   *
   * if (!answer.canceled) openCustomer(answer.result.id);
   * ```
   *
   * The short form of the loop of {@link DialogMethods.formAttempts}: it gets that loop's
   * {@link FormAttempt}, and the attempt is answered for it when it is done. The same as:
   *
   * ```ts
   * for await (const attempt of dialogs.formAttempts(config)) {
   *   try {
   *     result = await process(attempt);
   *     attempt.accept();
   *   } catch (error) {
   *     attempt.reject(errorText(error));
   *   }
   * }
   * ```
   *
   * What it may say itself through the attempt:
   *
   * - `attempt.reject("The name is taken.")`: a refusal that is no error. The dialog stays open
   *   with that note, and nothing more is answered for this submit.
   * - `attempt.accept(data)`: other data for the answer. The dialog still closes when `process`
   *   is done, with its result.
   * - `attempt.ask(…)`: a question first.
   *
   * When the user asks to close the dialog while it runs, {@link FormAttempt.signal} is aborted,
   * and an error thrown after that is neither shown nor reported: the close goes on.
   */
  process: (attempt: FormAttempt<Exclude<A, ButtonRole>>) => R | Promise<R>;
  /**
   * The note's text when {@link FormProcessConfig.process} fails: a text, or a function that
   * makes it from the error. Default: a general text of the library's (translated).
   *
   * An error that no function got is reported (`reportError()`: the console, the app's error
   * tracking), as the text does not tell it. A function decides itself what to do with an error
   * it does not know.
   */
  errorText?: string | ((error: unknown) => string);
  /**
   * See {@link FormAttemptsConfig.createAnother}: the next submit is `process`'s again. The
   * answer's `result` is that of the submit that closed the dialog.
   */
  createAnother?: boolean;
}

/**
 * The config of {@link DialogMethods.formAttempts}: the form dialog's config, and what needs a
 * loop.
 */
interface FormAttemptsConfig<A extends string = never> extends FormDialogConfig<A> {
  /**
   * Whether Cancel, Escape and the close button only *ask* to close. Default `false`: they
   * close the dialog at once. With `true` each of them is handed to the loop as a
   * {@link FormCloseAttempt} instead, and the caller decides: `accept()` closes the dialog as
   * canceled, `reject()` keeps it open with everything typed. The case it exists for is unsaved
   * changes ("Discard your changes?").
   *
   * With it the loop decides, by what only the caller knows. Where the plain question is enough
   * ("Discard your changes?", asked with changes), the dialog asks by itself:
   * {@link FormDialogConfig.confirmDiscard}. An abort (`abort()`, a signal, a disposed scope)
   * never asks.
   *
   * Behavioural, so it is not part of {@link DialogViewConfig}: fixed once the dialog is
   * open. Typed: with `guardClose: true` the loop gets `FormAttempt | FormCloseAttempt`.
   */
  guardClose?: boolean;
  /**
   * Whether the footer has a "Create another" checkbox (the text `dialogLabelCreateAnother`),
   * unchecked when the dialog opens. Default `false`. While it is checked,
   * {@link FormAttempt.accept} does not close the dialog: the form is reset (`form.reset()`,
   * which fires its `reset` event), a note is removed, the focus goes to the first field,
   * and the loop gets the next submit. {@link FormAttempt.another} tells the caller whether it
   * was checked, e.g. to reset form state of its own (controlled fields).
   *
   * Behavioural, so it is not part of {@link DialogViewConfig}: fixed once the dialog is open.
   */
  createAnother?: boolean;
}

// What a form dialog without `process` must not have: the options that need it.
type WithoutFormProcess = { [K in Exclude<keyof FormProcessConfig, keyof FormDialogConfig>]?: never };

// With `guardClose` the loop decides about closing: no `confirmDiscard` beside it.
type GuardClose<G extends boolean> =
  & { guardClose?: G }
  & ([G] extends [false] ? unknown : { confirmDiscard?: never });

/**
 * What a progress dialog paints, and what its `update()` changes: the view of the other
 * dialogs without details, and the bar's value.
 */
interface ProgressDialogViewConfig extends Omit<DialogViewConfig, 'details'> {
  /**
   * How far the task is, from `0` to `1` (clamped). Without it the bar is indeterminate:
   * the task's length is not known (yet). An `update({ value: undefined })` makes it
   * indeterminate again.
   */
  value?: number;
  /**
   * What the task is doing right now, e.g. `"Deleting report.pdf"`: one line below the bar,
   * small and muted, cut off with "…" when too long; also the bar's spoken value. `content`
   * above the bar says what the task is. A count or a percentage is the caller's to add
   * (`"3 of 20: report.pdf"`).
   */
  status?: string;
}

interface ProgressDialogConfig extends Omit<DialogConfig<never, 'cancel'>, 'details' | 'maximizable'> {
  /** See {@link ProgressDialogViewConfig.value}. */
  value?: number;
  /** See {@link ProgressDialogViewConfig.status}. */
  status?: string;
  /**
   * Whether the user can stop the task. Default `false`: no buttons, no close button, and
   * Escape does nothing. With `true`, a Cancel button (its text `buttons.cancel`), the
   * close button and Escape abort the handle's `signal`; the dialog stays, its Cancel
   * spinning, until the caller disposes the handle.
   *
   * Behavioural, so it is not part of {@link ProgressDialogViewConfig}: fixed once the
   * dialog is open.
   */
  cancelable?: boolean;
}

/**
 * A progress dialog on screen, driven by the caller's code and closed by disposing it
 * (`using`), also when the code throws:
 *
 * ```ts
 * using progress = dialogs.progress({ title: "Deleting files", cancelable: true });
 * for (const [index, file] of files.entries()) {
 *   await deleteFile(file, { signal: progress.signal });
 *   progress.update({ value: (index + 1) / files.length });
 * }
 * ```
 *
 * No result: the caller's code knows how the task went; errors stay its own. In a scope,
 * the disposed dialog stays (its buttons disabled) until the scope's next dialog or its
 * end, like an answered one; the next one replaces it, so `scope.success(…)` can follow
 * before the handle is disposed.
 */
interface ProgressDialogHandle {
  /**
   * Aborted when the task should stop: the user canceled (see
   * {@link ProgressDialogConfig.cancelable}), or the dialog was aborted (its
   * `abortSignal`, a disposed scope, `abortAll()`). Pass it on to the task's requests.
   */
  readonly signal: AbortSignal;
  /**
   * Re-render with a patched view: the bar's value, a text, a title. Omitted fields keep
   * their value, one that is `undefined` is not set any more. No-op once disposed, canceled or
   * replaced by the scope's next dialog.
   */
  update(patch: OptionalValues<ProgressDialogViewConfig>): void;
  /** The task is over: closes the dialog (in a scope, see above). */
  dispose(): void;
  /** The same as {@link dispose}, so the handle works with `using`. */
  [Symbol.dispose](): void;
}

// Not exported: the methods exist so DialogScope and DialogsController can
// share them. Code that wants to accept either writes the union of those two.
//
// `A` is the keys of `buttons` (see DialogButtons), inferred; the results get those that
// are not a built-in button's role, the keys of the dialog's own buttons.
interface DialogMethods {
  info<A extends string = never>(
    config: DialogConfig<A> & DialogDontAskAgainConfig,
  ): DialogHandle<MessageDialogResult<Exclude<A, ButtonRole>>>;
  success<A extends string = never>(
    config: DialogConfig<A> & DialogDontAskAgainConfig,
  ): DialogHandle<MessageDialogResult<Exclude<A, ButtonRole>>>;
  warn<A extends string = never>(
    config: DialogConfig<A> & DialogDontAskAgainConfig,
  ): DialogHandle<MessageDialogResult<Exclude<A, ButtonRole>>>;
  error<A extends string = never>(
    config: DialogConfig<A> & DialogDontAskAgainConfig,
  ): DialogHandle<MessageDialogResult<Exclude<A, ButtonRole>>>;
  confirm<A extends string = never>(
    config: ConfirmDialogConfig<A> & DialogDontAskAgainConfig,
  ): DialogHandle<ConfirmDialogResult<Exclude<A, ButtonRole>>>;
  decide<A extends string = never, Q extends boolean = false>(
    config: DecideDialogConfig<A> & AnswerRequired<Q>,
  ): DialogHandle<DecideDialogResult<Exclude<A, ButtonRole>, Q>>;
  /**
   * A form dialog, awaited for its answer. Its `content` is the form's fields, the answer has
   * their values (`data`, a {@link FormDialogData}).
   *
   * ```ts
   * // It closes with the first valid submit: the caller goes on with the data.
   * const answer = await dialogs.form({ title: "Edit customer", content });
   *
   * // With `process` it stays open, with the user's input, until that is done.
   * const answer = await dialogs.form({
   *   title: "Edit customer",
   *   content,
   *   process: ({ data }) => save(data),
   * });
   * ```
   *
   * `errorText` and `createAnother` only with `process` (see {@link FormProcessConfig}). Its
   * handle is not looped over: a form whose submits and requests to close the caller answers one
   * by one is {@link DialogMethods.formAttempts}.
   */
  form<A extends string = never, R = undefined>(
    config: FormProcessConfig<A, R> | (FormDialogConfig<A> & WithoutFormProcess),
  ): DialogHandle<FormDialogResult<Exclude<A, ButtonRole>, R>>;
  /**
   * A form dialog whose submits the caller answers one by one, in a loop over its handle (see
   * {@link FormAttemptsHandle}): it stays open, with the user's input, until an attempt is
   * accepted.
   *
   * ```ts
   * const dialog = dialogs.formAttempts({ title: "Edit customer", content });
   *
   * for await (const attempt of dialog) {
   *   (await save(attempt.data)) ? attempt.accept() : attempt.reject("The name is taken.");
   * }
   *
   * const answer = await dialog;
   * ```
   *
   * With {@link FormAttemptsConfig.guardClose}, the loop also gets the requests to close:
   *
   * ```ts
   * const dialog = dialogs.formAttempts({ title: "Edit customer", content, guardClose: true });
   *
   * for await (const attempt of dialog) {
   *   if (attempt.kind === "close") {
   *     const discard = !changed || (await attempt.askDiscard());
   *     discard ? attempt.accept() : attempt.reject();
   *   } else {
   *     (await save(attempt.data)) ? attempt.accept() : attempt.reject("The name is taken.");
   *   }
   * }
   * ```
   *
   * A plain save needs no loop: {@link DialogMethods.form} with `process`.
   */
  formAttempts<A extends string = never, G extends boolean = false>(
    config: FormAttemptsConfig<A> & GuardClose<G>,
  ): FormAttemptsHandle<Exclude<A, ButtonRole>, FormAttemptOf<G, Exclude<A, ButtonRole>>>;
  /**
   * A progress dialog for a task of the caller's: a bar, determinate or not, optionally
   * with Cancel. See {@link ProgressDialogHandle}.
   */
  progress(config: ProgressDialogConfig): ProgressDialogHandle;
  /**
   * Asks for one text: a form dialog with a text field, focused when it opens (its text selected,
   * or the part `selection` says); Enter confirms. The answer has the text as `value`. More than
   * one text field's worth (other fields): {@link DialogMethods.form}.
   *
   * ```ts
   * // It closes with the first valid submit: the caller goes on with the text.
   * const answer = await dialogs.prompt({ title: "New tag", label: "Name", required: true });
   *
   * // With `process` it stays open, with the user's text, until that is done.
   * const answer = await dialogs.prompt({
   *   title: "Rename file",
   *   label: "Name",
   *   value: file.name,
   *   selection: [0, file.name.lastIndexOf(".")],
   *   process: ({ value }) => rename(file, value),
   * });
   * ```
   *
   * `errorText` only with `process` (see {@link PromptProcessConfig}).
   */
  prompt<R = undefined>(
    config: PromptProcessConfig<R> | (PromptDialogConfig & WithoutPromptProcess),
  ): DialogHandle<PromptDialogResult<R>>;
}

/**
 * What the loop of {@link DialogMethods.formAttempts} gets: submits only, or with
 * `guardClose: true` (or a `boolean` that may be true) the requests to close too. Not
 * distributed, so `boolean` gives the union.
 */
type FormAttemptOf<G extends boolean, A extends string = never> = [G] extends [false] ? FormAttempt<A>
  : FormAttempt<A> | FormCloseAttempt;

/**
 * The dialogs of an app or a part of it, as promises of their answers:
 * `const dialogs = new DialogsController(this)`. A dialog is mounted in the `<ui-app-root>`
 * `host` is in (looked up when a scope's first dialog opens, across shadow roots), so it has that
 * provider's theme and texts; without a `host` (or one in no provider) in the page's provider (the
 * first in the document that is in no other and is shown), else in `document.body`.
 *
 * A `host` that takes reactive controllers (`addController()`, like a Lit element) has the open
 * dialogs aborted when it is disconnected: their callers get `{ canceled: true, aborted: true }`.
 */
declare class DialogsController {
  constructor(host?: Element);
  /**
   * Open a scope whose dialogs share one modal surface (the backdrop stays up for the
   * whole scope). An optional `signal` aborts every dialog opened in the scope.
   */
  scope(signal?: AbortSignal): DialogScope;
  /**
   * Close every dialog this controller still has on screen and settle their callers as
   * `{ canceled: true, aborted: true }` — the same result an `abortSignal` produces,
   * because it is the same situation: the dialog is gone and nobody can answer it any
   * more. Without this a caller awaiting `confirm()` would wait forever.
   *
   * The controller stays usable afterwards; it only lets go of what is open.
   */
  abortAll(): void;
}

// The methods that open a dialog, also the class's.
interface DialogsController extends DialogMethods {}

interface DialogScope extends DialogMethods {
  /**
   * Close the scope: tear down the shared modal surface and cancel anything still
   * pending in it. Call this directly when you aren't using a `using` declaration.
   */
  dispose(): void;
  /** The same as {@link dispose}, so a scope works with `using`. */
  [Symbol.dispose](): void;
}

// The three ways a dialog can end, named separately so each kind of dialog can say which
// of them it is actually able to produce. `canceled` tells a called-off dialog from one
// that goes on; `aborted` says who called it off.

/**
 * Not canceled: the dialog goes on with an action (`ok`, `confirm`, `decline` or the key
 * of a button of its own). `A` is which actions this kind allows, `T` any data it carries.
 */
interface DialogAnswered<A extends string, T = undefined> {
  /**
   * Called off, by the user (Cancel, Escape, the close button) or by the system
   * (`abort()`, an `abortSignal`, a disposed scope: then `aborted: true`). One check for
   * the early return: `if (result.canceled) return;`.
   */
  canceled: false;
  action: A;
  data: T;
}

/** A message acknowledged or a question answered. */
interface DialogQuestionAnswered<A extends string> extends DialogAnswered<A> {
  /**
   * Whether the user checked "Don't ask again" (see
   * {@link DialogDontAskAgainConfig.dontAskAgain}); `false` in a dialog without that checkbox.
   */
  dontAskAgain: boolean;
}

/** Canceled by the user: the Cancel button, the close button, Escape. */
interface DialogDismissed {
  /** See {@link DialogAnswered.canceled}. */
  canceled: true;
  aborted: false;
}

/** Canceled by the system: `abort()`, an `abortSignal`, a disposed scope. */
interface DialogAborted {
  /** See {@link DialogAnswered.canceled}. */
  canceled: true;
  aborted: true;
}

/**
 * Result of the acknowledge-only dialogs: info, success, warn, error.
 *
 * No {@link DialogDismissed}: these have no cancel button, and dismissing a message *is*
 * acknowledging it — so Escape and the close button resolve as `ok` like the button does.
 * The only way here without an answer is an abort.
 *
 * `A` in each: the keys of the dialog's own buttons (see {@link DialogButtons}).
 */
type MessageDialogResult<A extends string = never> = DialogQuestionAnswered<'ok' | A> | DialogAborted;
type ConfirmDialogResult<A extends string = never> =
  | DialogQuestionAnswered<'confirm' | A>
  | DialogDismissed
  | DialogAborted;
/** `Q`: whether the answer is required (see {@link DecideDialogConfig.answerRequired}). */
type DecideDialogResult<A extends string = never, Q extends boolean = false> =
  | DialogQuestionAnswered<'confirm' | 'decline' | A>
  | ([Q] extends [true] ? never : DialogDismissed)
  | DialogAborted;

/** A prompt confirmed: the field's text. */
interface PromptDialogAnswered<R = undefined> {
  /** See {@link DialogAnswered.canceled}. */
  canceled: false;
  action: 'confirm';
  /** The text of the field, as typed (`''` for an empty one). */
  value: string;
  /** What {@link PromptProcessConfig.process} returned; `undefined` without one. */
  result: R;
}

type PromptDialogResult<R = undefined> = PromptDialogAnswered<R> | DialogDismissed | DialogAborted;

/** A form dialog confirmed: the form's data. */
interface FormDialogAnswered<A extends string = never, R = undefined>
  extends DialogAnswered<'confirm' | A, FormDialogData>
{
  /** What {@link FormProcessConfig.process} returned; `undefined` without one. */
  result: R;
}

type FormDialogResult<A extends string = never, R = undefined> =
  | FormDialogAnswered<A, R>
  | DialogDismissed
  | DialogAborted;

/**
 * One valid submit of a form dialog, for the caller to answer: what the loop of
 * {@link DialogMethods.formAttempts} gets, and {@link FormProcessConfig.process}. The first
 * answer (`accept()` or `reject()`) counts.
 */
interface FormAttempt<A extends string = never> {
  /** Tells it apart from a {@link FormCloseAttempt} in a loop with `guardClose`. */
  readonly kind: 'submit';
  /** The button that submitted: the confirm button, or one of the dialog's own actions. */
  readonly action: 'confirm' | A;
  readonly data: FormDialogData;
  /**
   * Whether the "Create another" checkbox was checked at the submit (see
   * {@link FormAttemptsConfig.createAnother}): then {@link FormAttempt.accept} keeps the
   * dialog open. Always `false` without one.
   */
  readonly another: boolean;
  /**
   * Aborted when the save should stop: the user asked to close the dialog while the attempt is
   * not answered yet (Cancel, Escape, the close button), or the dialog was aborted. Pass it on to
   * the save's request: `save(attempt.data, { signal: attempt.signal })`.
   *
   * The user's request does not close the dialog at once (Cancel spins meanwhile): it waits for
   * the attempt's answer, so the dialog's answer never says "canceled" about a record that was
   * saved.
   *
   * - `accept()`: the save was done all the same. The dialog closes as confirmed, also with
   *   "Create another" checked.
   * - `reject()`: nothing was saved. The close goes on as any other (with `guardClose` as a
   *   {@link FormCloseAttempt}); a note is not shown.
   */
  readonly signal: AbortSignal;
  /**
   * Accept the submission: resolve the dialog and close it. Pass data to resolve with
   * something other than what was collected — normalised or server-completed values, say.
   * With "Create another" checked ({@link FormAttempt.another}) the dialog stays open
   * instead, its form reset for the next record, and the data is ignored.
   */
  accept(data?: FormDialogData): void;
  /**
   * Reject it: keep the dialog open (values preserved) and show a note, always styled as
   * an error: its text, or its text with a heading.
   *
   * ```ts
   * attempt.reject("The name is taken.");
   * attempt.reject({ message: "The name is taken.", title: "Not saved" });
   * ```
   *
   * Without a note it only stays open: for a form that shows its errors at its fields.
   */
  reject(note?: string | { message: string; title?: string }): void;
  /**
   * Ask a question in place of the dialog's content before deciding (see {@link FormAskConfig}).
   */
  ask<A extends string = never>(config: FormAskConfig<A>): Promise<FormAskResult<A>>;
  /**
   * Ask "Discard your changes?" in place of the content, with the dialog's own texts (translated):
   * `askDiscard()` is `ask()` with the library's discard question, its Discard (critical) and Keep
   * editing buttons and the title "Unsaved changes". Resolves `true` for Discard. Escape answers
   * Discard here (a second Escape leaves the form, the usual intent), and a line below the question
   * says so ("Press Esc to discard them.", only with a keyboard); the close button and Enter answer
   * Keep editing.
   */
  askDiscard(): Promise<boolean>;
}

/**
 * One valid submit of a prompt, for {@link PromptProcessConfig.process}: a {@link FormAttempt}
 * with the text in place of the form's data.
 */
interface PromptAttempt {
  /** The text of the field, as typed. */
  readonly value: string;
  /** See {@link FormAttempt.signal}. */
  readonly signal: AbortSignal;
  /**
   * See {@link FormAttempt.accept}; a text given here is the answer's `value` (a normalised one,
   * say).
   */
  accept(value?: string): void;
  /** See {@link FormAttempt.reject}. */
  reject(note?: string | { message: string; title?: string }): void;
  /** See {@link FormAttempt.ask}. */
  ask<A extends string = never>(config: FormAskConfig<A>): Promise<FormAskResult<A>>;
  /** See {@link FormAttempt.askDiscard}. */
  askDiscard(): Promise<boolean>;
}

/**
 * A question asked in the form dialog itself (`attempt.ask()`): for a moment the dialog
 * shrinks to the question and its buttons in place of its content ("Overwrite the existing
 * file?"). No second dialog on top. The form is hidden, not removed, so nothing typed is
 * lost. Configured and answered like {@link DialogsController.confirm}:
 *
 * ```ts
 * const result = await attempt.ask({
 *   content: "Save your changes?",
 *   buttons: {
 *     confirm: "Save",
 *     cancel: "Keep editing",
 *     discard: { text: "Discard", danger: true },
 *   },
 * });
 * if (result.canceled) return; // Keep editing, Escape, the close button
 * if (result.action === "discard") … // "confirm" | "discard"
 * ```
 */
interface FormAskConfig<A extends string = never> {
  /** The question. */
  content: string;
  /**
   * The header shows this title (and a question icon) instead of the dialog's own while
   * the question is asked. Without it only the icon is replaced.
   */
  title?: string;
  /**
   * The buttons, as in a dialog (see {@link DialogButtons}; `validate` has no meaning
   * here). Default: the dialog's "OK" and "Cancel".
   */
  buttons?: DialogButtons<'confirm' | 'cancel', A>;
  /**
   * A critical question (e.g. "Overwrite"): the confirm button in the danger style. Default
   * `false`.
   */
  critical?: boolean;
}

/**
 * The answer to {@link FormAttempt.ask}: the result of a confirm dialog. Aborted when the
 * dialog goes away while the question is asked.
 */
type FormAskResult<A extends string = never> =
  | DialogAnswered<'confirm' | Exclude<A, ButtonRole>>
  | DialogDismissed
  | DialogAborted;

/**
 * A request to close a form dialog (Cancel, Escape or the close button), handed to the loop
 * with {@link FormAttemptsConfig.guardClose}. Until it is answered, further requests to close
 * are dropped; a submit still works. A request while a submit is not answered yet comes after
 * that answer, and only if it was `reject()` (see {@link FormAttempt.signal}).
 */
interface FormCloseAttempt {
  readonly kind: 'close';
  /** Close the dialog: it resolves `{ canceled: true, aborted: false }`. */
  accept(): void;
  /** Keep it open, with everything typed. Shows nothing. */
  reject(): void;
  /**
   * Ask a question in place of the dialog's content before deciding (see {@link FormAskConfig}).
   */
  ask<A extends string = never>(config: FormAskConfig<A>): Promise<FormAskResult<A>>;
  /**
   * Ask "Discard your changes?" in place of the content, with the dialog's own texts (translated):
   * `askDiscard()` is `ask()` with the library's discard question, its Discard (critical) and Keep
   * editing buttons and the title "Unsaved changes". Resolves `true` for Discard. Escape answers
   * Discard here (a second Escape leaves the form, the usual intent), and a line below the question
   * says so ("Press Esc to discard them.", only with a keyboard); the close button and Enter answer
   * Keep editing.
   */
  askDiscard(): Promise<boolean>;
}

/**
 * What every dialog method returns: awaitable for the result, and a handle on the dialog
 * while it is up.
 *
 * `PromiseLike` rather than `Promise` on purpose — the contract is only "you can await
 * this", which leaves the implementation free to be a plain object instead of a real
 * promise with properties bolted on. A dialog never rejects: cancelling and aborting are
 * results, not errors, so there is no `catch` to promise.
 */
interface DialogHandle<R> extends PromiseLike<R> {
  /** True while the dialog can still be answered. Goes false the moment it settles. */
  readonly pending: boolean;
  /**
   * Take the dialog away and settle it as `{ canceled: true, aborted: true }` — the
   * imperative twin of {@link DialogConfig.abortSignal}. No-op once settled.
   */
  abort(): void;
  /**
   * Re-render the open dialog with patched view config — a new title, relabelled buttons,
   * different content. Omitted fields keep their current value, one that is `undefined` is not set
   * any more.
   *
   * Only {@link DialogViewConfig} fields are accepted: behavioural options live one level
   * down (`abortSignal`, `validate`) and are fixed once the dialog is open. A slot whose
   * value is unchanged is not re-projected, so relabelling a button cannot disturb the
   * caller's content or anything the user has typed into it. No-op once settled.
   */
  update(patch: OptionalValues<DialogViewConfig>): void;
}

/**
 * The handle of {@link DialogMethods.formAttempts}: everything {@link DialogHandle} has, and the
 * dialog's attempts to loop over (`for await`). The loop ends when the dialog does; await the
 * handle for its answer then.
 *
 * The loop is what answers the dialog: each attempt gets its `accept()` or `reject()`, and a
 * loop that is left while the dialog is open (`break`, `return`, an error thrown in it) aborts
 * the dialog. Without a loop, the first valid submit is accepted.
 */
type FormAttemptsHandle<
  A extends string = never,
  T extends FormAttempt<string> | FormCloseAttempt = FormAttempt<A>,
> = DialogHandle<FormDialogResult<A>> & AsyncIterable<T>;
