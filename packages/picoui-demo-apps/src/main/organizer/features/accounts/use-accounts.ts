import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useToasts } from 'picoui/react';

import { useAccountSource } from '../../app/sources.js';

export { useAccountChange, useAccounts };

const accountsKey = ['accounts'] as const;

function useAccounts() {
  const source = useAccountSource();

  return useQuery({ queryKey: accountsKey, queryFn: () => source.accounts() });
}

/**
 * Runs a change of the accounts: afterwards they are asked again, and so is the mail, which is theirs; a failure
 * shows as a toast. The function it gives resolves with whether the change was made.
 */
function useAccountChange(): (change: () => Promise<void>, done?: string) => Promise<boolean> {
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
      void queries.invalidateQueries({ queryKey: accountsKey });
      void queries.invalidateQueries({ queryKey: ['mail'] });
    }
  };
}
