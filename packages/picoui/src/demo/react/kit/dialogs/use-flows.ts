import { useDialogs, useToasts } from '../../../../main/react/index.js';
import type { FlowSuccess, MicroAppFlows } from './api/flows.js';

export { useFlows };

/**
 * The two shapes most flows have, on the dialogs and toasts: a form dialog then a toast (`formFlow`), and a
 * confirmation that runs the change in its scope then a toast (`confirmFlow`); each resolves whether it was done.
 */
function useFlows(): MicroAppFlows {
  const dialogs = useDialogs();
  const toasts = useToasts();

  const toast = (success: FlowSuccess | undefined) => {
    if (success !== undefined) {
      toasts.success(typeof success === 'string' ? success : success());
    }
  };

  return {
    dialogs,
    toasts,
    formFlow: async ({ success, ...options }) => {
      const result = await dialogs.form(options);

      if (result.canceled) {
        return false;
      }

      toast(success);

      return true;
    },
    confirmFlow: async ({ critical = false, run, success, ...options }) => {
      {
        using scope = dialogs.scope();
        const result = await scope.confirm({ ...options, critical });

        if (result.canceled) {
          return false;
        }

        await run();
      }

      toast(success);

      return true;
    },
  };
}
