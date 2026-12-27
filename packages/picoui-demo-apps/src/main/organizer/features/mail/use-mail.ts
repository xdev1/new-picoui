import { keepPreviousData, useIsFetching, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { useToasts } from 'picoui/react';

import { useMailSource } from '../../app/sources.js';
import type { MailAccount, MailFolder, MessageQuery, MessageSummary } from '../../domain/mail.js';

export {
  mailKeys,
  useDebounced,
  useMailAccounts,
  useMailChange,
  useMailFolders,
  useMailRefresh,
  useMessage,
  useMessages,
};

// A connection to a mail server lasts one request, so nothing tells of new mail: the folders and the shown
// messages are asked again every minute.
const REFRESH_INTERVAL = 60_000;

/** The keys of what is cached of the mail. */
const mailKeys = {
  accounts: ['mail', 'accounts'],
  folders: ['mail', 'folders'],
  messages: ['mail', 'messages'],
  message: ['mail', 'message'],
} as const;

/** A value that follows the given one once it stayed the same for a moment: a typed text, asked for when typed. */
function useDebounced<Value>(value: Value, delay = 300): Value {
  const [settled, setSettled] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);

    return () => clearTimeout(timer);
  }, [value, delay]);

  return settled;
}

function useMailAccounts() {
  const mail = useMailSource();

  return useQuery({ queryKey: mailKeys.accounts, queryFn: () => mail.accounts() });
}

/** The folders of all accounts; an account whose server fails has none, and its error is among `errors`. */
function useMailFolders(accounts: readonly MailAccount[]) {
  const mail = useMailSource();

  return useQueries({
    queries: accounts.map((account) => ({
      queryKey: [...mailKeys.folders, account.id],
      queryFn: () => mail.folders(account),
      refetchInterval: REFRESH_INTERVAL,
    })),
    combine: (results) => ({
      folders: results.flatMap(({ data }) => data ?? []),
      pending: results.some(({ isPending }) => isPending),
      errors: results.flatMap(({ error }, index) => {
        const account = accounts[index];

        return error === null || account === undefined ? [] : [{ account, message: error.message }];
      }),
    }),
  });
}

/** A folder's messages; while others are asked for (another search), those before stay. */
function useMessages(folder: MailFolder | undefined, query: MessageQuery) {
  const mail = useMailSource();

  return useQuery({
    queryKey: [...mailKeys.messages, folder?.id, query],
    queryFn: () => mail.messages(folder!, query),
    enabled: folder !== undefined,
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_INTERVAL,
  });
}

/** A whole message. Reading an unread one marks it as read, so its list and its folder's number are asked again. */
function useMessage(summary: MessageSummary | undefined) {
  const mail = useMailSource();
  const queries = useQueryClient();

  return useQuery({
    queryKey: [...mailKeys.message, summary?.id],
    queryFn: async () => {
      const message = await mail.message(summary!);

      if (summary!.unread) {
        void queries.invalidateQueries({ queryKey: mailKeys.folders });
        void queries.invalidateQueries({ queryKey: mailKeys.messages });
      }

      return message;
    },
    enabled: summary !== undefined,
    staleTime: Infinity,
  });
}

/**
 * Asks the servers for new mail now, not at the next minute: `refresh()` asks the folders and the shown messages
 * again; `refreshing` while they are asked for, also by themselves.
 */
function useMailRefresh(): { refresh: () => void; refreshing: boolean } {
  const queries = useQueryClient();
  const fetching = useIsFetching({ queryKey: mailKeys.folders }) + useIsFetching({ queryKey: mailKeys.messages });

  return {
    refresh: () => {
      void queries.invalidateQueries({ queryKey: mailKeys.folders });
      void queries.invalidateQueries({ queryKey: mailKeys.messages });
    },
    refreshing: fetching > 0,
  };
}

/**
 * Runs a change of the mail: afterwards the folders and the messages are asked again; a failure shows as a toast.
 * The function it gives resolves with whether the change was made.
 */
function useMailChange(): (change: () => Promise<void>, done?: string) => Promise<boolean> {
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
      void queries.invalidateQueries({ queryKey: mailKeys.folders });
      void queries.invalidateQueries({ queryKey: mailKeys.messages });
    }
  };
}
