import type { DialogWidth, FormAttempt, FormCloseAttempt } from 'picoui';

export type { ViewDialogs, ViewToasts };

// What the flows use of picoui's dialogs and toasts; every stack's have it, with its content `C`.

type FormDialogConfig<C> = {
  title: string;
  subtitle?: string;
  surface?: 'drawer';
  width?: DialogWidth;
  maximizable?: boolean;
  content: C;
  buttons: { confirm: string };
  /** A request to close is asked in the loop too. */
  guardClose: true;
  nativeValidation?: boolean;
  createAnother?: boolean;
};

type ConfirmDialogConfig = {
  title: string;
  content?: string;
  buttons: { confirm: string; cancel: string };
  critical: boolean;
};

type InfoDialogConfig<C> = {
  title: string;
  content: C | string;
  surface?: 'drawer';
  width?: DialogWidth;
  icon?: false;
  buttons?: { ok: string };
};

type Answer = PromiseLike<{ readonly canceled: boolean }>;

type ViewDialogs<C> = {
  form(config: FormDialogConfig<C>): Answer & AsyncIterable<FormAttempt | FormCloseAttempt>;
  info(config: InfoDialogConfig<C>): PromiseLike<unknown>;
  /** Several dialogs on one surface: a question, then the change it asks for. */
  scope(): Disposable & { confirm(config: ConfirmDialogConfig): Answer };
};

type ViewToasts = {
  success(message: string): unknown;
  error(message: string): unknown;
};
