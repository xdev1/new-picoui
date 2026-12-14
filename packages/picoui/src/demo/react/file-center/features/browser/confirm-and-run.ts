import type { useDialogs } from '../../../kit/dialogs/index.js';

export { confirmAndRun };

type Dialogs = ReturnType<typeof useDialogs>;

type ConfirmOptions = {
  critical?: boolean;
};

// A confirmation in a scope: it stays open while `run` changes the data, and closes when that is done. Critical by
// default (a danger button, no confirm on Enter); a plain one for what can be undone (moving into the trash).
// Resolves `true` when confirmed and done.
async function confirmAndRun(
  dialogs: Dialogs,
  config: Parameters<Dialogs['confirm']>[0],
  run: () => Promise<void>,
  { critical = true }: ConfirmOptions = {},
): Promise<boolean> {
  using scope = dialogs.scope();
  if ((await scope.confirm({ ...config, critical })).canceled) {
    return false;
  }

  await run();

  return true;
}
