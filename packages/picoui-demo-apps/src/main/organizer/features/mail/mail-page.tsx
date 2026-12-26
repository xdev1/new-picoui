import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';

import { Alert, Button, ListDetail, RadioGroup, StatusView, useDialogs } from 'picoui/react';

import { useMailSource } from '../../app/sources.js';
import type { MailAccount, MailDraft, MailFolder, Message, MessageFilter, MessageSummary } from '../../domain/mail.js';
import { folderOfKind, forwardOf, replyTo } from '../../domain/mail.js';
import { dateTimeText } from '../../shared/format.js';
import { appIcons } from '../../shared/icons.js';
import { ListHead } from '../../shared/list-head.js';
import { ComposeDialog } from './compose-dialog.js';
import type { FolderActions } from './folder-tree.js';
import { FolderTree } from './folder-tree.js';
import type { MessageActions } from './message-entry.js';
import { messageItem } from './message-entry.js';
import type { ComposeKind } from './message-view.js';
import { MessageView } from './message-view.js';
import { useDebounced, useMailAccounts, useMailChange, useMailFolders, useMessages } from './use-mail.js';

export { MailPage };

// How many messages a folder shows at first, and how many more with each "Show more".
const PAGE_SIZE = 50;

const filters: readonly { value: MessageFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'starred', label: 'Starred' },
];

/** A message that is not written yet. */
const emptyDraft = ({ id, signature }: MailAccount): MailDraft => ({
  account: id,
  to: [],
  cc: [],
  bcc: [],
  subject: '',
  text: signature === '' ? '' : `\n\n${signature}`,
  attachments: [],
});

/** How many messages a list has: "7 messages", or "50 of 1,234" while not all of them show. */
function countText(shown: number, total: number): string {
  const number = new Intl.NumberFormat('en-US');

  return shown < total
    ? `${number.format(shown)} of ${number.format(total)}`
    : `${number.format(total)} ${total === 1 ? 'message' : 'messages'}`;
}

// The module "Mail": the accounts' folders on the left, the messages of the chosen one, the chosen message beside them.
function MailPage() {
  const mail = useMailSource();
  const dialogs = useDialogs();
  const navigate = useNavigate();
  const change = useMailChange();
  const today = Temporal.Now.plainDateISO().toString();
  const { data: accounts = [], error: accountsError, isPending: accountsPending } = useMailAccounts();
  const { folders, errors: folderErrors } = useMailFolders(accounts);
  const [folderId, setFolderId] = useState('');
  const [filter, setFilter] = useState<MessageFilter>('all');
  const [text, setText] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  // The message that is read, as its list had it: it stays open when the search or the filter hides it.
  const [opened, setOpened] = useState<MessageSummary>();
  // A message that is written; the key makes each one a dialog of its own.
  const [draft, setDraft] = useState<{ key: number; draft: MailDraft }>();
  // The chosen folder, else the first inbox: the folders come after the page.
  const folder = folders.find(({ id }) => id === folderId) ?? folders.find(({ kind }) => kind === 'inbox')
    ?? folders[0];
  const searched = useDebounced(text.trim());
  const { data: page, error: listError, isPending: listPending, refetch } = useMessages(folder, {
    filter,
    text: searched,
    limit,
  });
  const shown = page?.messages ?? [];
  const total = page?.total ?? 0;
  // The message as its list has it now (its marks may have changed), else as it was opened.
  const summary = shown.find(({ id }) => id === opened?.id) ?? opened;
  const folderOf = (message: MessageSummary) => folders.find(({ id }) => id === message.folder);

  const compose = (started: MailDraft) => setDraft({ key: Date.now(), draft: started });

  const close = (message: MessageSummary) => {
    if (message.id === opened?.id) {
      setOpened(undefined);
    }
  };

  const moveTo = (message: MessageSummary, to: MailFolder) => {
    close(message);
    void change(() => mail.move([message], to), `Moved to ${to.name}`);
  };

  /** What is done with a message, by where it is. */
  const actionsOf = (inFolder: MailFolder | undefined): MessageActions => {
    const account = inFolder?.account ?? '';
    const archive = folderOfKind(folders, account, 'archive');
    const junk = folderOfKind(folders, account, 'junk');
    const trash = folderOfKind(folders, account, 'trash');

    return {
      markUnread: (message, unread) => void change(() => mail.mark([message], { unread })),
      star: (message, starred) => void change(() => mail.mark([message], { starred })),
      ...(archive === undefined || archive.id === inFolder?.id ? {} : {
        archive: (message) => moveTo(message, archive),
      }),
      ...(junk === undefined || junk.id === inFolder?.id ? {} : { junk: (message) => moveTo(message, junk) }),

      async remove(message) {
        if (trash !== undefined && trash.id !== inFolder?.id) {
          moveTo(message, trash);

          return;
        }

        const answer = await dialogs.confirm({
          critical: true,
          title: 'Delete message',
          content: 'Delete this message for good? It cannot be restored.',
          buttons: { confirm: 'Delete' },
        });

        if (!answer.canceled) {
          close(message);
          void change(() => mail.remove([message]), 'Message deleted');
        }
      },
    };
  };

  const folderActions: FolderActions = {
    markAllRead: (marked) => void change(() => mail.markAllRead(marked)),

    async empty(emptied) {
      const answer = await dialogs.confirm({
        critical: true,
        title: `Empty ${emptied.name}`,
        content: `Delete all messages of "${emptied.name}" for good? They cannot be restored.`,
        buttons: { confirm: 'Delete all' },
      });

      if (!answer.canceled) {
        setOpened((message) => (message?.folder === emptied.id ? undefined : message));
        void change(() => mail.empty(emptied), `${emptied.name} emptied`);
      }
    },

    async create(accountId) {
      const account = accounts.find(({ id }) => id === accountId);
      const answer = await dialogs.prompt({ title: 'New folder', label: 'Name', required: true });

      if (!answer.canceled && account !== undefined) {
        void change(() => mail.createFolder(account, answer.value.trim()), 'Folder created');
      }
    },

    async rename(renamed) {
      const answer = await dialogs.prompt({
        title: 'Rename folder',
        label: 'Name',
        value: renamed.name,
        required: true,
      });

      if (!answer.canceled && answer.value.trim() !== renamed.name) {
        void change(() => mail.renameFolder(renamed, answer.value.trim()), 'Folder renamed');
      }
    },

    async remove(removed) {
      const answer = await dialogs.confirm({
        critical: true,
        title: 'Delete folder',
        content: `Delete the folder "${removed.name}" with all its messages? They cannot be restored.`,
        buttons: { confirm: 'Delete' },
      });

      if (!answer.canceled) {
        setOpened((message) => (message?.folder === removed.id ? undefined : message));
        void change(() => mail.removeFolder(removed), 'Folder deleted');
      }
    },
  };

  const select = (id: string) => {
    setFolderId(id);
    setLimit(PAGE_SIZE);
    setOpened(undefined);
  };

  const composeFrom = (kind: ComposeKind, message: Message) => {
    const account = accounts.find(({ id }) => id === folderOf(message)?.account);

    if (account !== undefined) {
      const when = dateTimeText(message.date);

      compose(
        kind === 'forward' ? forwardOf(message, account, when) : replyTo(message, account, kind === 'replyAll', when),
      );
    }
  };

  if (accountsError !== null) {
    return <StatusView kind="error" heading="The accounts could not be loaded" message={accountsError.message} />;
  }

  if (!accountsPending && accounts.length === 0) {
    return (
      <StatusView
        kind="empty"
        heading="No mail account yet"
        message="Add an account to read and write mail here."
        actionLabel="Add account"
        onAction={() => void navigate({ to: '/accounts' })}
      />
    );
  }

  const writer = accounts.find(({ id }) => id === folder?.account) ?? accounts[0];
  const listActions = actionsOf(folder);
  const openedFolder = summary === undefined ? undefined : folderOf(summary);

  return (
    <div className="organizer__body" data-panes="list">
      <aside className="organizer__side" aria-label="Folders">
        <Button
          type="button"
          variant="primary"
          disabled={writer === undefined}
          onClick={() => writer !== undefined && compose(emptyDraft(writer))}
        >
          {appIcons.pencil}
          New message
        </Button>
        {folderErrors.map(({ account, message }) => (
          <Alert key={account.id} tone="danger" heading={account.name}>{message}</Alert>
        ))}
        <FolderTree
          accounts={accounts}
          folders={folders}
          active={folder?.id ?? ''}
          onSelect={select}
          actions={folderActions}
        />
      </aside>
      <ListDetail
        className="organizer__list-detail"
        label={folder?.name ?? 'Messages'}
        listWidth="21em"
        items={shown.map((each) => messageItem(each, today, listActions))}
        selected={summary?.id ?? ''}
        onSelect={(id) => setOpened(shown.find((each) => each.id === id))}
        top={
          <ListHead
            title={folder?.name ?? ''}
            count={listPending && folder !== undefined ? 'Loading…' : countText(shown.length, total)}
            searchLabel="Search messages"
            text={text}
            onTextChange={(typed) => {
              setText(typed);
              setLimit(PAGE_SIZE);
            }}
          >
            <RadioGroup
              className="organizer__unlabeled"
              label="Show"
              appearance="segmented"
              options={filters}
              value={filter}
              onChange={(value) => {
                setFilter(value as MessageFilter);
                setLimit(PAGE_SIZE);
              }}
            />
            {listError !== null && (
              <Alert
                tone="danger"
                actions={<Button type="button" size="small" onClick={() => void refetch()}>Try again</Button>}
              >
                {listError.message}
              </Alert>
            )}
            {shown.length < total && (
              <Button type="button" variant="link" onClick={() => setLimit(limit + PAGE_SIZE)}>
                Show more
              </Button>
            )}
          </ListHead>
        }
        empty={
          <StatusView
            kind="empty"
            heading="No message selected"
            message="Choose a message in the list to read it here."
          />
        }
      >
        {summary !== undefined && (
          <MessageView
            key={summary.id}
            summary={summary}
            folders={folders.filter(({ id, account }) => account === openedFolder?.account && id !== openedFolder.id)}
            actions={actionsOf(openedFolder)}
            onMove={moveTo}
            onCompose={composeFrom}
          />
        )}
      </ListDetail>
      {draft !== undefined && (
        <ComposeDialog
          key={draft.key}
          draft={draft.draft}
          accounts={accounts}
          onClose={() => setDraft(undefined)}
        />
      )}
    </div>
  );
}
