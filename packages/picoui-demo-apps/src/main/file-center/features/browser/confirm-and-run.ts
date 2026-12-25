import type { useDialogs, useToasts } from '../../../kit/dialogs/index.js';

export { confirmAndRun, errorText };

type Dialogs = ReturnType<typeof useDialogs>;
type Toasts = ReturnType<typeof useToasts>;

// What to tell the user of an error of the service.
const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

type ConfirmOptions = {
  critical?: boolean;
};

// A confirmation in a scope: it stays open while `run` changes the data, and closes when that is done. Critical by
// default (a danger button, no confirm on Enter); a plain one for what can be undone (moving into the trash).
// Resolves `true` when confirmed and done; what went wrong is a toast.
async function confirmAndRun(
  dialogs: Dialogs,
  toasts: Toasts,
  config: Parameters<Dialogs['confirm']>[0],
  run: () => Promise<void>,
  { critical = true }: ConfirmOptions = {},
): Promise<boolean> {
  using scope = dialogs.scope();
  if ((await scope.confirm({ ...config, critical })).canceled) {
    return false;
  }

  try {
    await run();
  } catch (error) {
    toasts.error(errorText(error));
    return false;
  }

  return true;
}
