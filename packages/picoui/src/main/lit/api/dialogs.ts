import type { ButtonRole, FormAttempt, FormCloseAttempt } from '../../index.js';
import type {
  ConfirmDialogConfigOf,
  DialogConfigOf,
  DialogHandleOf,
  DialogScopeOf,
  DialogViewConfigOf,
  FormDialogConfigOf,
  FormDialogHandleOf,
  ProgressDialogConfigOf,
  ProgressDialogHandleOf,
  ProgressDialogViewConfigOf,
  PromptDialogConfigOf,
} from '../../wrappers/api/index.js';
import type { LitContent } from './content.js';

export type {
  ConfirmDialogConfig,
  DialogConfig,
  DialogHandle,
  DialogScope,
  DialogViewConfig,
  FormDialogConfig,
  FormDialogHandle,
  ProgressDialogConfig,
  ProgressDialogHandle,
  ProgressDialogViewConfig,
  PromptDialogConfig,
};

/** The element's `DialogViewConfig`, with Lit content. */
type DialogViewConfig = DialogViewConfigOf<LitContent>;

/** The element's `DialogConfig`, with Lit content. */
type DialogConfig<A extends string = never, R extends ButtonRole = 'ok'> = DialogConfigOf<LitContent, A, R>;

/** The element's `ConfirmDialogConfig`, with Lit content. */
type ConfirmDialogConfig<A extends string = never, R extends ButtonRole = 'confirm' | 'cancel'> = ConfirmDialogConfigOf<
  LitContent,
  A,
  R
>;

/** The element's `PromptDialogConfig`, with Lit content. */
type PromptDialogConfig = PromptDialogConfigOf<LitContent>;

/** The element's `FormDialogConfig`, with Lit content: the form's fields are its `content`. */
type FormDialogConfig<A extends string = never> = FormDialogConfigOf<LitContent, A>;

/** The element's `ProgressDialogViewConfig`, with Lit content. */
type ProgressDialogViewConfig = ProgressDialogViewConfigOf<LitContent>;

/** The element's `ProgressDialogConfig`, with Lit content. */
type ProgressDialogConfig = ProgressDialogConfigOf<LitContent>;

/** The element's `DialogHandle`; `update()` takes Lit content. */
type DialogHandle<R> = DialogHandleOf<LitContent, R>;

/** The element's `FormDialogHandle`; `update()` takes Lit content. */
type FormDialogHandle<
  A extends string = never,
  T extends FormAttempt<string> | FormCloseAttempt = FormAttempt<A>,
> = FormDialogHandleOf<LitContent, A, T>;

/** The element's `ProgressDialogHandle`; `update()` takes Lit content. */
type ProgressDialogHandle = ProgressDialogHandleOf<LitContent>;

/** The element's `DialogScope`, with Lit content. */
type DialogScope = DialogScopeOf<LitContent>;
