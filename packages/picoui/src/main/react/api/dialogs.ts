import type { ReactNode } from 'react';

import type {
  ButtonRole,
  ConfirmDialogResult,
  DecideDialogResult,
  DialogOptOutConfig,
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
  PromptDialogResult,
} from '../../index.js';

export type {
  ConfirmDialogConfig,
  DialogConfig,
  DialogContent,
  DialogFormConfirm,
  DialogFormProps,
  DialogFormResult,
  DialogHandle,
  DialogScope,
  DialogsController,
  DialogViewConfig,
  FormDialogConfig,
  FormDialogHandle,
  ProgressDialogConfig,
  ProgressDialogHandle,
  ProgressDialogViewConfig,
  PromptDialogConfig,
};

/**
 * What a dialog shows in one of its places (the title, the content, the icon, a note): anything React renders. A
 * text is the dialog's own; anything else is rendered by React inside the dialog, in the tree of the app's
 * `AppRoot`, so the app's context reaches it and it keeps its state while the dialog is open.
 */
type DialogContent = ReactNode;

// The places of a dialog, as the React components take them. `icon`: `true` and `false` as the element's (the
// built-in icon, none).
type ReactPlaces = {
  title?: DialogContent;
  subtitle?: DialogContent;
  icon?: DialogContent;
  intro?: DialogContent;
  content?: DialogContent;
  outro?: DialogContent;
  details?: DialogContent;
};

// A config of the element's with React content in the places it has.
type WithReactContent<T> = Omit<T, keyof ReactPlaces> & Pick<ReactPlaces, Extract<keyof T, keyof ReactPlaces>>;

/** The element's `DialogViewConfig`, with React content. */
type DialogViewConfig = WithReactContent<ElementDialogViewConfig>;

/** The element's `DialogConfig`, with React content. */
type DialogConfig<A extends string = never, R extends ButtonRole = 'ok'> = WithReactContent<ElementDialogConfig<A, R>>;

/** The element's `ConfirmDialogConfig`, with React content. */
type ConfirmDialogConfig<A extends string = never, R extends ButtonRole = 'confirm' | 'cancel'> = WithReactContent<
  ElementConfirmDialogConfig<A, R>
>;

/** The element's `PromptDialogConfig`, with React content. */
type PromptDialogConfig = WithReactContent<ElementPromptDialogConfig>;

/** The element's `FormDialogConfig`, with React content: the form's fields are its `content`. */
type FormDialogConfig<A extends string = never> = WithReactContent<ElementFormDialogConfig<A>>;

/** The element's `ProgressDialogViewConfig`, with React content. */
type ProgressDialogViewConfig = WithReactContent<ElementProgressDialogViewConfig>;

/** The element's `ProgressDialogConfig`, with React content. */
type ProgressDialogConfig = WithReactContent<ElementProgressDialogConfig>;

/** The element's `DialogHandle`; `update()` takes React content. */
type DialogHandle<R> = Omit<ElementDialogHandle<R>, 'update'> & {
  update(patch: Partial<DialogViewConfig>): void;
};

/** The element's `FormDialogHandle`; `update()` takes React content. */
type FormDialogHandle<
  A extends string = never,
  T extends FormAttempt<string> | FormCloseAttempt = FormAttempt<A>,
> = DialogHandle<FormDialogResult<A>> & AsyncIterable<T>;

/** The element's `ProgressDialogHandle`; `update()` takes React content. */
type ProgressDialogHandle = Omit<ElementProgressDialogHandle, 'update'> & {
  update(patch: Partial<ProgressDialogViewConfig>): void;
};

// The element's dialog methods, with React content: the same dialogs and answers.
type DialogMethods = {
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
  form<A extends string = never, G extends boolean = false>(
    config: FormDialogConfig<A> & { guardClose?: G },
  ): FormDialogHandle<Exclude<A, ButtonRole>, FormAttemptOf<G, Exclude<A, ButtonRole>>>;
  progress(config: ProgressDialogConfig): ProgressDialogHandle;
  prompt(config: PromptDialogConfig): DialogHandle<PromptDialogResult>;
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

/** The props of `DialogForm`. */
type DialogFormProps = {
  /** Run when the user confirms the dialog, in place of the dialog's own validation. */
  confirm: DialogFormConfirm;
  /** Whether the form has changes: then a request to close the dialog asks first ("Discard your changes?"). */
  dirty?: () => boolean;
  /** The form's fields. */
  children?: ReactNode;
};

/**
 * The dialogs of the app's `AppRoot` (`useDialogs()`): the element's controller, with React content. Mounted in the
 * `AppRoot`, so the dialogs have its theme and texts.
 */
type DialogsController = DialogMethods & Pick<ElementDialogsController, 'abortAll' | 'optIn'> & {
  /** A scope whose dialogs share one modal surface; an optional `signal` aborts every dialog opened in it. */
  scope(signal?: AbortSignal): DialogScope;
};

/** The element's `DialogScope`, with React content. */
type DialogScope = DialogMethods & Pick<ElementDialogScope, 'dispose' | typeof Symbol.dispose>;
