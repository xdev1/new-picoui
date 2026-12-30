import type {
  ButtonRole,
  ConfirmDialogResult,
  DecideDialogResult,
  DialogDontAskAgainConfig,
  ConfirmDialogConfig as ElementConfirmDialogConfig,
  DialogConfig as ElementDialogConfig,
  DialogHandle as ElementDialogHandle,
  DialogScope as ElementDialogScope,
  DialogsController as ElementDialogsController,
  DialogViewConfig as ElementDialogViewConfig,
  FormDialogConfig as ElementFormDialogConfig,
  ProgressDialogConfig as ElementProgressDialogConfig,
  ProgressDialogHandle as ElementProgressDialogHandle,
  ProgressDialogViewConfig as ElementProgressDialogViewConfig,
  PromptDialogConfig as ElementPromptDialogConfig,
  FormAttempt,
  FormAttemptOf,
  FormCloseAttempt,
  FormDialogResult,
  MessageDialogResult,
  OptionalValues,
  PromptDialogResult,
} from '../../index.js';

export type {
  ConfirmDialogConfigOf,
  DialogConfigOf,
  DialogFormConfirm,
  DialogFormResult,
  DialogHandleOf,
  DialogScopeOf,
  DialogsControllerOf,
  DialogViewConfigOf,
  FormDialogConfigOf,
  FormDialogHandleOf,
  ProgressDialogConfigOf,
  ProgressDialogHandleOf,
  ProgressDialogViewConfigOf,
  PromptDialogConfigOf,
};

// The dialogs' API with a framework's content `C` in place of DOM nodes, for its wrappers.

// The places of a dialog, as the wrappers take them. `icon`: `true` and `false` as the element's (the
// built-in icon, none).
type Places<C> = {
  title?: C;
  subtitle?: C;
  headerActions?: C;
  icon?: C;
  intro?: C;
  content?: C;
  outro?: C;
  details?: C;
};

// A config of the element's with content `C` in the places it has.
type WithContent<T, C> = Omit<T, keyof Places<C>> & Pick<Places<C>, Extract<keyof T, keyof Places<C>>>;

/** The element's `DialogViewConfig`, with content `C`. */
type DialogViewConfigOf<C> = WithContent<ElementDialogViewConfig, C>;

/** The element's `DialogConfig`, with content `C`. */
type DialogConfigOf<C, A extends string = never, R extends ButtonRole = 'ok'> = WithContent<
  ElementDialogConfig<A, R>,
  C
>;

/** The element's `ConfirmDialogConfig`, with content `C`. */
type ConfirmDialogConfigOf<C, A extends string = never, R extends ButtonRole = 'confirm' | 'cancel'> = WithContent<
  ElementConfirmDialogConfig<A, R>,
  C
>;

/** The element's `PromptDialogConfig`, with content `C`. */
type PromptDialogConfigOf<C> = WithContent<ElementPromptDialogConfig, C>;

/** The element's `FormDialogConfig`, with content `C`: the form's fields are its `content`. */
type FormDialogConfigOf<C, A extends string = never> = WithContent<ElementFormDialogConfig<A>, C>;

/** The element's `ProgressDialogViewConfig`, with content `C`. */
type ProgressDialogViewConfigOf<C> = WithContent<ElementProgressDialogViewConfig, C>;

/** The element's `ProgressDialogConfig`, with content `C`. */
type ProgressDialogConfigOf<C> = WithContent<ElementProgressDialogConfig, C>;

/** The element's `DialogHandle`; `update()` takes content `C`. */
type DialogHandleOf<C, R> = Omit<ElementDialogHandle<R>, 'update'> & {
  update(patch: OptionalValues<DialogViewConfigOf<C>>): void;
};

/** The element's `FormDialogHandle`; `update()` takes content `C`. */
type FormDialogHandleOf<
  C,
  A extends string = never,
  T extends FormAttempt<string> | FormCloseAttempt = FormAttempt<A>,
> = DialogHandleOf<C, FormDialogResult<A>> & AsyncIterable<T>;

/** The element's `ProgressDialogHandle`; `update()` takes content `C`. */
type ProgressDialogHandleOf<C> = Omit<ElementProgressDialogHandle, 'update'> & {
  update(patch: OptionalValues<ProgressDialogViewConfigOf<C>>): void;
};

// The element's dialog methods, with content `C`: the same dialogs and answers.
type DialogMethods<C> = {
  info<A extends string = never>(
    config: DialogConfigOf<C, A> & DialogDontAskAgainConfig,
  ): DialogHandleOf<C, MessageDialogResult<Exclude<A, ButtonRole>>>;
  success<A extends string = never>(
    config: DialogConfigOf<C, A> & DialogDontAskAgainConfig,
  ): DialogHandleOf<C, MessageDialogResult<Exclude<A, ButtonRole>>>;
  warn<A extends string = never>(
    config: DialogConfigOf<C, A> & DialogDontAskAgainConfig,
  ): DialogHandleOf<C, MessageDialogResult<Exclude<A, ButtonRole>>>;
  error<A extends string = never>(
    config: DialogConfigOf<C, A> & DialogDontAskAgainConfig,
  ): DialogHandleOf<C, MessageDialogResult<Exclude<A, ButtonRole>>>;
  confirm<A extends string = never>(
    config: ConfirmDialogConfigOf<C, A> & DialogDontAskAgainConfig,
  ): DialogHandleOf<C, ConfirmDialogResult<Exclude<A, ButtonRole>>>;
  decide<A extends string = never>(
    config: ConfirmDialogConfigOf<C, A, 'confirm' | 'decline' | 'cancel'> & DialogDontAskAgainConfig,
  ): DialogHandleOf<C, DecideDialogResult<Exclude<A, ButtonRole>>>;
  form<A extends string = never, G extends boolean = false>(
    config: FormDialogConfigOf<C, A> & { guardClose?: G },
  ): FormDialogHandleOf<C, Exclude<A, ButtonRole>, FormAttemptOf<G, Exclude<A, ButtonRole>>>;
  progress(config: ProgressDialogConfigOf<C>): ProgressDialogHandleOf<C>;
  prompt(config: PromptDialogConfigOf<C>): DialogHandleOf<C, PromptDialogResult>;
};

/**
 * How a `DialogForm`'s `confirm` went:
 *
 * - `{ ok: true }`: done (saved): the dialog closes as confirmed.
 * - `{ ok: false }`: not valid: the dialog stays open, the focus goes to the first invalid field.
 * - `{ ok: false, error }`: failed (the save): the dialog stays open and shows `error` as its note.
 */
type DialogFormResult = { ok: true } | { ok: false; error?: string };

/**
 * A form's own confirmation, run when the user confirms its dialog: it validates, does the work (saves) and says
 * how it went. While its promise is pending, the dialog's button shows its spinner.
 */
type DialogFormConfirm = () => DialogFormResult | Promise<DialogFormResult>;

/**
 * The dialogs of the nearest `AppRoot` (`useDialogs()`): the element's controller, with content `C`. Mounted in
 * the `AppRoot`, so the dialogs have its theme and texts.
 */
type DialogsControllerOf<C> = DialogMethods<C> & Pick<ElementDialogsController, 'abortAll'> & {
  /** A scope whose dialogs share one modal surface; an optional `signal` aborts every dialog opened in it. */
  scope(signal?: AbortSignal): DialogScopeOf<C>;
};

/** The element's `DialogScope`, with content `C`. */
type DialogScopeOf<C> = DialogMethods<C> & Pick<ElementDialogScope, 'dispose' | typeof Symbol.dispose>;
