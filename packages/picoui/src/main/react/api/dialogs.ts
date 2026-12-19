import type { ReactNode } from 'react';

import type { ButtonRole, FormAttempt, FormCloseAttempt } from '../../index.js';
import type {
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
} from '../../wrappers/api/index.js';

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
 * What a dialog shows in one of its places (the title, the content, the icon, a note): anything
 * React renders. A text is the dialog's own; anything else is rendered by React inside the dialog,
 * in the tree of the app's `AppRoot`, so the app's context reaches it and it keeps its state while
 * the dialog is open.
 */
type DialogContent = ReactNode;

/** The element's `DialogViewConfig`, with React content. */
type DialogViewConfig = DialogViewConfigOf<DialogContent>;

/** The element's `DialogConfig`, with React content. */
type DialogConfig<A extends string = never, R extends ButtonRole = 'ok'> = DialogConfigOf<DialogContent, A, R>;

/** The element's `ConfirmDialogConfig`, with React content. */
type ConfirmDialogConfig<A extends string = never, R extends ButtonRole = 'confirm' | 'cancel'> = ConfirmDialogConfigOf<
  DialogContent,
  A,
  R
>;

/** The element's `PromptDialogConfig`, with React content. */
type PromptDialogConfig = PromptDialogConfigOf<DialogContent>;

/** The element's `FormDialogConfig`, with React content: the form's fields are its `content`. */
type FormDialogConfig<A extends string = never> = FormDialogConfigOf<DialogContent, A>;

/** The element's `ProgressDialogViewConfig`, with React content. */
type ProgressDialogViewConfig = ProgressDialogViewConfigOf<DialogContent>;

/** The element's `ProgressDialogConfig`, with React content. */
type ProgressDialogConfig = ProgressDialogConfigOf<DialogContent>;

/** The element's `DialogHandle`; `update()` takes React content. */
type DialogHandle<R> = DialogHandleOf<DialogContent, R>;

/** The element's `FormDialogHandle`; `update()` takes React content. */
type FormDialogHandle<
  A extends string = never,
  T extends FormAttempt<string> | FormCloseAttempt = FormAttempt<A>,
> = FormDialogHandleOf<DialogContent, A, T>;

/** The element's `ProgressDialogHandle`; `update()` takes React content. */
type ProgressDialogHandle = ProgressDialogHandleOf<DialogContent>;

/** The props of `DialogForm`. */
type DialogFormProps = {
  /** Run when the user confirms the dialog, in place of the dialog's own validation. */
  confirm: DialogFormConfirm;
  /**
   * Whether the form has changes: then a request to close the dialog asks first ("Discard your
   * changes?").
   */
  dirty?: () => boolean;
  /** The form's fields. */
  children?: ReactNode;
};

/**
 * The dialogs of the app's `AppRoot` (`useDialogs()`): the element's controller, with React
 * content. Mounted in the `AppRoot`, so the dialogs have its theme and texts.
 */
type DialogsController = DialogsControllerOf<DialogContent>;

/** The element's `DialogScope`, with React content. */
type DialogScope = DialogScopeOf<DialogContent>;
