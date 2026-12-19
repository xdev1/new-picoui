// -------------------------------------------------------------------
// # The dialog vocabulary
//
// The controller call surface (DialogsController / DialogsControllerConfig) plus the
// per-dialog config and result types.
// -------------------------------------------------------------------

import type { FormDialogData } from '../../components/dialogs/form-data.js';
import type { DialogContent } from './content.js';

export type {
  ButtonRole,
  ConfirmDialogConfig,
  ConfirmDialogResult,
  DecideDialogResult,
  DialogAborted,
  DialogAnswered,
  DialogButton,
  DialogButtons,
  DialogButtonVariant,
  DialogConfig,
  DialogDismissed,
  DialogHandle,
  DialogOptOutConfig,
  DialogOptOutStore,
  DialogScope,
  DialogSurface,
  DialogsController,
  DialogsControllerConfig,
  DialogType,
  DialogViewConfig,
  DialogWidth,
  FormAskConfig,
  FormAskResult,
  FormAttempt,
  FormAttemptOf,
  FormCloseAttempt,
  FormDialogConfig,
  FormDialogHandle,
  FormDialogResult,
  MessageDialogResult,
  ProgressDialogConfig,
  ProgressDialogHandle,
  ProgressDialogViewConfig,
  PromptDialogAnswered,
  PromptDialogConfig,
  PromptDialogResult,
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
 * Where a dialog is shown, independent of its type (see {@link DialogConfig.surface}):
 * `"dialog"` is the centered box, `"drawer"` a full-height panel sliding in from the
 * inline-end edge.
 */
type DialogSurface = 'dialog' | 'drawer';

/**
 * How wide a dialog or a drawer is (see {@link DialogConfig.width}): `"default"` the
 * surface's own sizing (a centered dialog fits its text, up to 26em; a drawer is
 * `"medium"`), `"medium"`, `"wide"` and `"extraWide"` the theme's `mediumWidth` (30em),
 * `wideWidth` (48em) and `extraWideWidth` (64em), `"full"` the whole viewport but a margin
 * (2em on each side of a dialog, 2em on the open side of a drawer). Never wider than the
 * viewport.
 */
type DialogWidth = 'default' | 'medium' | 'wide' | 'extraWide' | 'full';

/**
 * A footer button's look. `"primary"` is only the built-in confirm or OK button; `"danger"`
 * is the confirm button of a critical dialog, or a button of its own (e.g. "Delete").
 */
type DialogButtonVariant = 'primary' | 'secondary' | 'danger' | 'link';

/**
 * A button of a dialog's own (see {@link DialogButtons}). Like the built-in ones it ends
 * the dialog: the result's `action` is its key.
 */
interface DialogButton {
  text: string;
  /** Default `"secondary"`. `"link"`: text only, e.g. "Not now". */
  variant?: Exclude<DialogButtonVariant, 'primary'>;
  /**
   * Form dialogs only. Default `true`: it submits like the confirm button (native
   * validation, {@link FormDialogConfig.validate}). `false` skips that; the result carries the
   * form's data either way. A form that confirms itself (`<Form confirm>`) is not run for
   * a button of its own: the caller handles it from the result.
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
 *   delete: { text: "Delete", variant: "danger" },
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

interface DialogsControllerConfig {
  /**
   * Where a dialog is mounted: read each time one opens. Default (and while it returns nothing):
   * the page's `AppRootElement` (the first in the document that is in no other), so the dialogs
   * have its theme and texts; `document.body` without one. A dialog takes the theme and the texts
   * of the provider it is mounted in, like every element of this package. A modal `<dialog>` is in
   * the top layer wherever it is.
   */
  mountTarget?: () => ParentNode | null | undefined;
  /**
   * Header-icon policy for this controller's dialogs, overridden per dialog by
   * {@link DialogViewConfig.icon}. `true` (the default) uses the built-in icon for each type
   * (messages and questions have one, forms and progress dialogs none), `false`
   * shows none, a function decides per type (and whether the dialog is
   * {@link ConfirmDialogConfig.critical}) — returning `true` for the built-in one, `false`
   * for none, or content of its own.
   */
  icons?: boolean | ((dialogType: DialogType, critical: boolean) => Node | boolean);
  /**
   * Whether the browser validates the forms of this controller's dialogs itself (see
   * {@link FormDialogConfig.nativeValidation}, which overrides it per dialog). Default
   * `true`. An app whose form layer shows its own errors (e.g. by a schema) sets
   * `false` once here.
   */
  nativeValidation?: boolean;
  /**
   * The default of {@link FormDialogConfig.disableInvalidConfirm} for this controller's
   * forms, which a dialog's own value overrides. Default `false`.
   */
  disableInvalidConfirm?: boolean;
  /**
   * Where the answers of the dialogs the user opted out of are kept (see
   * {@link DialogOptOutConfig.optOutKey}): the app's choice, e.g. the user's settings on
   * the server. There is no default (a browser's storage is not the user's), so a dialog
   * with an `optOutKey` throws without one.
   */
  optOutStore?: DialogOptOutStore;
}

/**
 * The app's store of the dialogs the user opted out of ("Don't ask again"), by key: the
 * answer (the result's `action`, e.g. `"confirm"`). Each method may return a promise.
 */
interface DialogOptOutStore {
  /** The answer kept under the key, or `undefined` for none (the dialog asks then). */
  get(key: string): string | undefined | Promise<string | undefined>;
  /** Keeps the answer the user gave with "Don't ask again" checked. */
  set(key: string, action: string): void | Promise<void>;
  /** Forgets it: the dialog asks again (see {@link DialogsController.optIn}). */
  remove(key: string): void | Promise<void>;
}

/** The opt-out of a message, confirm or decide dialog (not of a critical one). */
interface DialogOptOutConfig {
  /**
   * The key under which the user can opt out of this dialog: a checkbox in the footer,
   * "Don't ask again" (confirm, decide) or "Don't show again" (the messages). Checked,
   * the answer (not Cancel) is kept in the controller's
   * {@link DialogsControllerConfig.optOutStore}, and the next call with the key resolves
   * with it at once, without a dialog. A kept answer that the dialog no longer has (a
   * button removed) asks again.
   *
   * Ignored in a critical dialog (`critical` may be computed, so no type error): a
   * destructive action always asks. Not in forms and progress dialogs.
   *
   * Behavioural, so it is not part of {@link DialogViewConfig}: fixed once the dialog is open.
   */
  optOutKey?: string;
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
   * Header icon. `true` shows the built-in icon for this dialog type, `false` hides it,
   * content supplies a custom icon; omit to defer to the controller's
   * {@link DialogsControllerConfig.icons} policy.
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
}

interface FormDialogConfig<A extends string = never> extends Omit<ConfirmDialogConfig<A>, 'details'> {
  /**
   * The caller's check of the form (e.g. a schema). Run when a confirm-type button is
   * clicked, after native constraint validation
   * (`reportValidity()`) passes and before the attempt is submitted. Return `false` to
   * keep the dialog open - unlike `reject()`, which is for server-round-trip results,
   * this is for a caller-owned validation library (Zod, Valibot, ...) that native HTML5
   * constraints can't express.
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
   * disabled while it is not valid. Default `false` (the controller's
   * {@link DialogsControllerConfig.disableInvalidConfirm}). Only the look
   * (`aria-disabled`): a click still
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
   * Whether Cancel, Escape and the close button only *ask* to close. Default `false`: they
   * close the dialog at once. With `true`, while the handle is iterated (`for await`), each
   * of them is handed to the loop as a {@link FormCloseAttempt} instead, and the caller
   * decides: `accept()` closes the dialog as canceled, `reject()` keeps it open with
   * everything typed. The case it exists for is unsaved changes ("Discard your changes?").
   *
   * Only the caller knows whether something would be lost. Without `guardClose` (or without
   * a loop) the dialog never asks; with it the loop decides. An abort (`abort()`, a signal,
   * a disposed scope) never asks.
   *
   * Behavioural, so it is not part of {@link DialogViewConfig}: fixed once the dialog is
   * open. Typed: with `guardClose: true` the loop gets `FormAttempt | FormCloseAttempt`.
   */
  guardClose?: boolean;
  /**
   * Whether the footer has a "Create another" checkbox (the text `labelCreateAnother`),
   * unchecked when the dialog opens. Default `false`. While it is checked,
   * {@link FormAttempt.accept} does not close the dialog: the form is reset (`form.reset()`,
   * which fires its `reset` event), a note is removed, the focus goes to the first field,
   * and the loop gets the next submit. So it needs the loop (`for await`): a form that is
   * only awaited closes on its first submit. {@link FormAttempt.another} tells the caller
   * whether it was checked, e.g. to reset form state of its own (controlled fields).
   *
   * Behavioural, so it is not part of {@link DialogViewConfig}: fixed once the dialog is open.
   */
  createAnother?: boolean;
}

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
   * their value. No-op once disposed, canceled or replaced by the scope's next dialog.
   */
  update(patch: Partial<ProgressDialogViewConfig>): void;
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
    config: DialogConfig<A> & DialogOptOutConfig,
  ): DialogHandle<MessageDialogResult<Exclude<A, ButtonRole>>>;
  success<A extends string = never>(
    config: DialogConfig<A> & DialogOptOutConfig,
  ): DialogHandle<MessageDialogResult<Exclude<A, ButtonRole>>>;
  warn<A extends string = never>(
    config: DialogConfig<A> & DialogOptOutConfig,
  ): DialogHandle<MessageDialogResult<Exclude<A, ButtonRole>>>;
  error<A extends string = never>(
    config: DialogConfig<A> & DialogOptOutConfig,
  ): DialogHandle<MessageDialogResult<Exclude<A, ButtonRole>>>;
  confirm<A extends string = never>(
    config: ConfirmDialogConfig<A> & DialogOptOutConfig,
  ): DialogHandle<ConfirmDialogResult<Exclude<A, ButtonRole>>>;
  decide<A extends string = never>(
    config: ConfirmDialogConfig<A, 'confirm' | 'decline' | 'cancel'> & DialogOptOutConfig,
  ): DialogHandle<DecideDialogResult<Exclude<A, ButtonRole>>>;
  /**
   * A form dialog. One method covers both submission styles, because
   * {@link FormDialogHandle} is awaitable *and* async-iterable:
   *
   * ```ts
   * // optimistic — resolves on the first valid submit and closes
   * const result = await dialogs.form({ title: "Edit customer", content });
   *
   * // pessimistic — stays open, with the user's input intact, until the server agrees
   * const form = dialogs.form({ title: "Edit customer", content });
   * for await (const attempt of form) {
   *   (await save(attempt.data)) ? attempt.accept() : attempt.reject("Name taken");
   * }
   * ```
   *
   * Awaiting without iterating auto-accepts the first valid submit, so the short form
   * needs no separate method.
   *
   * With {@link FormDialogConfig.guardClose}, the loop also gets the requests to close:
   *
   * ```ts
   * const form = dialogs.form({ title: "Edit customer", content, guardClose: true });
   * for await (const attempt of form) {
   *   if (attempt.kind === "close") {
   *     const discard = !changed || (await attempt.askDiscard());
   *     discard ? attempt.accept() : attempt.reject();
   *   } else {
   *     (await save(attempt.data)) ? attempt.accept() : attempt.reject("Name taken");
   *   }
   * }
   * ```
   */
  form<A extends string = never, G extends boolean = false>(
    config: FormDialogConfig<A> & { guardClose?: G },
  ): FormDialogHandle<Exclude<A, ButtonRole>, FormAttemptOf<G, Exclude<A, ButtonRole>>>;
  /**
   * A progress dialog for a task of the caller's: a bar, determinate or not, optionally
   * with Cancel. See {@link ProgressDialogHandle}.
   */
  progress(config: ProgressDialogConfig): ProgressDialogHandle;
  /**
   * Asks for one text: a form dialog with a text field, focused when it opens (its text selected);
   * Enter confirms. The answer has the text as `value`. More than one text field's worth (other
   * fields, a check on the server): {@link DialogMethods.form}.
   *
   * ```ts
   * const answer = await dialogs.prompt({
   *   title: "Rename file",
   *   label: "Name",
   *   value: file.name,
   *   required: true,
   * });
   * if (!answer.canceled) rename(file, answer.value);
   * ```
   */
  prompt(config: PromptDialogConfig): DialogHandle<PromptDialogResult>;
}

/**
 * What a form dialog's loop gets: submits only, or with `guardClose: true` (or a `boolean`
 * that may be true) the requests to close too. Not distributed, so `boolean` gives the union.
 */
type FormAttemptOf<G extends boolean, A extends string = never> = [G] extends [false] ? FormAttempt<A>
  : FormAttempt<A> | FormCloseAttempt;

interface DialogsController extends DialogMethods {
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
  /**
   * The user wants the dialog back: forgets the answer kept under the key (see
   * {@link DialogOptOutConfig.optOutKey}), so the next call asks again. E.g. "Show all
   * hints again" on a settings page, for each of the app's keys. Throws without an
   * {@link DialogsControllerConfig.optOutStore}.
   */
  optIn(key: string): Promise<void>;
}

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
type MessageDialogResult<A extends string = never> = DialogAnswered<'ok' | A> | DialogAborted;
type ConfirmDialogResult<A extends string = never> =
  | DialogAnswered<'confirm' | A>
  | DialogDismissed
  | DialogAborted;
type DecideDialogResult<A extends string = never> =
  | DialogAnswered<'confirm' | 'decline' | A>
  | DialogDismissed
  | DialogAborted;
/** A prompt confirmed: the field's text. */
interface PromptDialogAnswered {
  /** See {@link DialogAnswered.canceled}. */
  canceled: false;
  action: 'confirm';
  /** The text of the field, as typed (`''` for an empty one). */
  value: string;
}

type PromptDialogResult = PromptDialogAnswered | DialogDismissed | DialogAborted;

type FormDialogResult<A extends string = never> =
  | DialogAnswered<'confirm' | A, FormDialogData>
  | DialogDismissed
  | DialogAborted;

/** One submission of a form dialog while iterating for retry (see {@link DialogMethods.form}). */
interface FormAttempt<A extends string = never> {
  /** Tells it apart from a {@link FormCloseAttempt} in a loop with `guardClose`. */
  readonly kind: 'submit';
  /** The button that submitted: the confirm button, or one of the dialog's own actions. */
  readonly action: 'confirm' | A;
  readonly data: FormDialogData;
  /**
   * Whether the "Create another" checkbox was checked at the submit (see
   * {@link FormDialogConfig.createAnother}): then {@link FormAttempt.accept} keeps the
   * dialog open. Always `false` without one.
   */
  readonly another: boolean;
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
 *     discard: { text: "Discard", variant: "danger" },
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
 * with {@link FormDialogConfig.guardClose}. Until it is answered, further requests to close
 * are dropped; a submit still works.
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
   * different content. Omitted fields keep their current value.
   *
   * Only {@link DialogViewConfig} fields are accepted: behavioural options live one level
   * down (`abortSignal`, `validate`) and are fixed once the dialog is open. A slot whose
   * value is unchanged is not re-projected, so relabelling a button cannot disturb the
   * caller's content or anything the user has typed into it. No-op once settled.
   */
  update(patch: Partial<DialogViewConfig>): void;
}

/**
 * A form dialog's handle: everything {@link DialogHandle} has, plus async iteration over
 * submit attempts. `for await` it to intercept each submit and accept/reject (retry with
 * a note); await it for the final result once the loop ends.
 */
type FormDialogHandle<
  A extends string = never,
  T extends FormAttempt<string> | FormCloseAttempt = FormAttempt<A>,
> = DialogHandle<FormDialogResult<A>> & AsyncIterable<T>;
