import type {
  ButtonRole,
  ConfirmDialogResult,
  DecideDialogResult,
  DialogDontAskAgainConfig,
  ConfirmDialogConfig as ElementConfirmDialogConfig,
  DecideDialogConfig as ElementDecideDialogConfig,
  DialogConfig as ElementDialogConfig,
  DialogHandle as ElementDialogHandle,
  DialogScope as ElementDialogScope,
  DialogsController as ElementDialogsController,
  DialogViewConfig as ElementDialogViewConfig,
  FormAttemptsConfig as ElementFormAttemptsConfig,
  FormDialogConfig as ElementFormDialogConfig,
  FormProcessConfig as ElementFormProcessConfig,
  ProgressDialogConfig as ElementProgressDialogConfig,
  ProgressDialogHandle as ElementProgressDialogHandle,
  ProgressDialogViewConfig as ElementProgressDialogViewConfig,
  PromptDialogConfig as ElementPromptDialogConfig,
  PromptProcessConfig as ElementPromptProcessConfig,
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
  DecideDialogConfigOf,
  DialogConfigOf,
  DialogFormConfirm,
  DialogFormResult,
  DialogHandleOf,
  DialogScopeOf,
  DialogsControllerOf,
  DialogViewConfigOf,
  FormAttemptsConfigOf,
  FormAttemptsHandleOf,
  FormDialogConfigOf,
  FormProcessConfigOf,
  ProgressDialogConfigOf,
  ProgressDialogHandleOf,
  ProgressDialogViewConfigOf,
  PromptDialogConfigOf,
  PromptProcessConfigOf,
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

/** The element's `DecideDialogConfig`, with content `C`. */
type DecideDialogConfigOf<C, A extends string = never> = WithContent<ElementDecideDialogConfig<A>, C>;

// What `answerRequired` means for a decide dialog's types: no text for a Cancel that is not there.
type AnswerRequired<Q extends boolean> =
  & { answerRequired?: Q }
  & ([Q] extends [true] ? { buttons?: { cancel?: never } } : unknown);

/** The element's `PromptDialogConfig`, with content `C`. */
type PromptDialogConfigOf<C> = WithContent<ElementPromptDialogConfig, C>;

/** The element's `PromptProcessConfig`, with content `C`. */
type PromptProcessConfigOf<C, R = unknown> = WithContent<ElementPromptProcessConfig<R>, C>;

// What a prompt without `process` must not have: the options that need it.
type WithoutPromptProcess = {
  [K in Exclude<keyof ElementPromptProcessConfig, keyof ElementPromptDialogConfig>]?: never;
};

/** The element's `FormDialogConfig`, with content `C`: the form's fields are its `content`. */
type FormDialogConfigOf<C, A extends string = never> = WithContent<ElementFormDialogConfig<A>, C>;

/** The element's `FormProcessConfig`, with content `C`. */
type FormProcessConfigOf<C, A extends string = never, R = unknown> = WithContent<ElementFormProcessConfig<A, R>, C>;

/** The element's `FormAttemptsConfig`, with content `C`. */
type FormAttemptsConfigOf<C, A extends string = never> = WithContent<ElementFormAttemptsConfig<A>, C>;

// What a form dialog without `process` must not have: the options that need it.
type WithoutFormProcess = { [K in Exclude<keyof ElementFormProcessConfig, keyof ElementFormDialogConfig>]?: never };

// With `guardClose` the loop decides about closing: no `confirmDiscard` beside it.
type GuardClose<G extends boolean> =
  & { guardClose?: G }
  & ([G] extends [false] ? unknown : { confirmDiscard?: never });

/** The element's `ProgressDialogViewConfig`, with content `C`. */
type ProgressDialogViewConfigOf<C> = WithContent<ElementProgressDialogViewConfig, C>;

/** The element's `ProgressDialogConfig`, with content `C`. */
type ProgressDialogConfigOf<C> = WithContent<ElementProgressDialogConfig, C>;

/** The element's `DialogHandle`; `update()` takes content `C`. */
type DialogHandleOf<C, R> = Omit<ElementDialogHandle<R>, 'update'> & {
  update(patch: OptionalValues<DialogViewConfigOf<C>>): void;
};

/** The element's `FormAttemptsHandle`; `update()` takes content `C`. */
type FormAttemptsHandleOf<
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
  decide<A extends string = never, Q extends boolean = false>(
    config: DecideDialogConfigOf<C, A> & AnswerRequired<Q>,
  ): DialogHandleOf<C, DecideDialogResult<Exclude<A, ButtonRole>, Q>>;
  form<A extends string = never, R = undefined>(
    config: FormProcessConfigOf<C, A, R> | (FormDialogConfigOf<C, A> & WithoutFormProcess),
  ): DialogHandleOf<C, FormDialogResult<Exclude<A, ButtonRole>, R>>;
  formAttempts<A extends string = never, G extends boolean = false>(
    config: FormAttemptsConfigOf<C, A> & GuardClose<G>,
  ): FormAttemptsHandleOf<C, Exclude<A, ButtonRole>, FormAttemptOf<G, Exclude<A, ButtonRole>>>;
  progress(config: ProgressDialogConfigOf<C>): ProgressDialogHandleOf<C>;
  prompt<R = undefined>(
    config: PromptProcessConfigOf<C, R> | (PromptDialogConfigOf<C> & WithoutPromptProcess),
  ): DialogHandleOf<C, PromptDialogResult<R>>;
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
