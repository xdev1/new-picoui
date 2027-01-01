import type { ButtonRole, FormAttempt, FormCloseAttempt } from '../../index.js';
import type {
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
} from '../../wrappers/api/index.js';
import type { VueContent } from './content.js';

export type {
  ConfirmDialogConfig,
  DecideDialogConfig,
  DialogConfig,
  DialogFormConfirm,
  DialogFormProps,
  DialogFormResult,
  DialogHandle,
  DialogScope,
  DialogsController,
  DialogViewConfig,
  FormAttemptsConfig,
  FormAttemptsHandle,
  FormDialogConfig,
  FormProcessConfig,
  ProgressDialogConfig,
  ProgressDialogHandle,
  ProgressDialogViewConfig,
  PromptDialogConfig,
  PromptProcessConfig,
};

/** The element's `DialogViewConfig`, with Vue content. */
type DialogViewConfig = DialogViewConfigOf<VueContent>;

/** The element's `DialogConfig`, with Vue content. */
type DialogConfig<A extends string = never, R extends ButtonRole = 'ok'> = DialogConfigOf<VueContent, A, R>;

/** The element's `ConfirmDialogConfig`, with Vue content. */
type ConfirmDialogConfig<A extends string = never, R extends ButtonRole = 'confirm' | 'cancel'> = ConfirmDialogConfigOf<
  VueContent,
  A,
  R
>;

/** The element's `DecideDialogConfig`, with Vue content. */
type DecideDialogConfig<A extends string = never> = DecideDialogConfigOf<VueContent, A>;

/** The element's `PromptDialogConfig`, with Vue content. */
type PromptDialogConfig = PromptDialogConfigOf<VueContent>;

/** The element's `PromptProcessConfig`, with Vue content. */
type PromptProcessConfig<R = unknown> = PromptProcessConfigOf<VueContent, R>;

/** The element's `FormDialogConfig`, with Vue content: the form's fields are its `content`. */
type FormDialogConfig<A extends string = never> = FormDialogConfigOf<VueContent, A>;

/** The element's `FormProcessConfig`, with Vue content. */
type FormProcessConfig<A extends string = never, R = unknown> = FormProcessConfigOf<VueContent, A, R>;

/** The element's `FormAttemptsConfig`, with Vue content. */
type FormAttemptsConfig<A extends string = never> = FormAttemptsConfigOf<VueContent, A>;

/** The element's `ProgressDialogViewConfig`, with Vue content. */
type ProgressDialogViewConfig = ProgressDialogViewConfigOf<VueContent>;

/** The element's `ProgressDialogConfig`, with Vue content. */
type ProgressDialogConfig = ProgressDialogConfigOf<VueContent>;

/** The element's `DialogHandle`; `update()` takes Vue content. */
type DialogHandle<R> = DialogHandleOf<VueContent, R>;

/** The element's `FormAttemptsHandle`; `update()` takes Vue content. */
type FormAttemptsHandle<
  A extends string = never,
  T extends FormAttempt<string> | FormCloseAttempt = FormAttempt<A>,
> = FormAttemptsHandleOf<VueContent, A, T>;

/** The element's `ProgressDialogHandle`; `update()` takes Vue content. */
type ProgressDialogHandle = ProgressDialogHandleOf<VueContent>;

/** The props of `DialogForm`; its content is the form's fields. */
type DialogFormProps = {
  /** Run when the user confirms the dialog, in place of the dialog's own validation. */
  confirm: DialogFormConfirm;
  /**
   * Whether the form has changes: then a request to close the dialog asks first ("Discard your
   * changes?").
   */
  dirty?: (() => boolean) | undefined;
};

/**
 * The dialogs of the app's `AppRoot` (`useDialogs()`): the element's controller, with Vue content.
 * Mounted in the `AppRoot`, so the dialogs have its theme and texts.
 */
type DialogsController = DialogsControllerOf<VueContent>;

/** The element's `DialogScope`, with Vue content. */
type DialogScope = DialogScopeOf<VueContent>;
