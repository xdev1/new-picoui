import type { QueryKey } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';

import { useToasts } from 'picoui/react';

export { useChange };

/**
 * Runs a change of what a source keeps: afterwards what is cached under the key is asked again; a failure shows as
 * a toast. The function it gives resolves with whether the change was made.
 */
function useChange(queryKey: QueryKey): (change: () => Promise<void>, done?: string) => Promise<boolean> {
  const queries = useQueryClient();
  const toasts = useToasts();

  return async (change, done) => {
    try {
      await change();

      if (done !== undefined) {
        toasts.success(done);
      }

      return true;
    } catch (error) {
      toasts.error(error instanceof Error ? error.message : String(error));

      return false;
    } finally {
      void queries.invalidateQueries({ queryKey });
    }
  };
}
