import type { useDialogs, useToasts } from '../../../../../main/react/index.js';

export type { ConfirmFlowOptions, FlowSuccess, FormFlowOptions, MicroAppFlows };

type Dialogs = ReturnType<typeof useDialogs>;

/** The success toast's text; a function when it depends on what was saved (read after the save). */
type FlowSuccess = string | (() => string);

/** A form dialog (`dialogs.form`), then the success toast (none without `success`). */
type FormFlowOptions = Parameters<Dialogs['form']>[0] & { success?: FlowSuccess };

/** A confirmation that runs the change in its scope, then the success toast (none without `success`). */
type ConfirmFlowOptions = Parameters<Dialogs['confirm']>[0] & {
  /** A danger button, no confirm on Enter: for a change that loses something (a delete). */
  critical?: boolean;
  /** The change: the dialog stays open, its button spinning, until it is done. */
  run: () => Promise<unknown>;
  success?: FlowSuccess;
};

/** What `useFlows` gives. */
type MicroAppFlows = {
  /** The dialogs (`useDialogs`), for the other flows. */
  dialogs: Dialogs;
  /** The toasts (`useToasts`). */
  toasts: ReturnType<typeof useToasts>;
  /** `true` when saved (the form saves itself before the dialog closes), `false` when canceled. */
  formFlow: (options: FormFlowOptions) => Promise<boolean>;
  /** `true` when confirmed and done, `false` when canceled. */
  confirmFlow: (options: ConfirmFlowOptions) => Promise<boolean>;
};
