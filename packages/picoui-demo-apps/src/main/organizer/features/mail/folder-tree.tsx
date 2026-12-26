import type { MenuItem, NavTreeItem } from 'picoui/react';
import { NavTree } from 'picoui/react';

import type { MailAccount, MailFolder, MailFolderKind } from '../../domain/mail.js';
import { iconImages } from '../../shared/icons.js';

export type { FolderActions };
export { FolderTree };

/** What a folder's menu does. */
type FolderActions = {
  markAllRead: (folder: MailFolder) => void;
  /** Removes all its messages. */
  empty: (folder: MailFolder) => void;
  /** A new folder in the account. */
  create: (account: string) => void;
  rename: (folder: MailFolder) => void;
  remove: (folder: MailFolder) => void;
};

type FolderTreeProps = {
  accounts: readonly MailAccount[];
  folders: readonly MailFolder[];
  /** The chosen folder's id. */
  active: string;
  onSelect: (id: string) => void;
  actions: FolderActions;
};

const folderIcons: Readonly<Record<MailFolderKind, string>> = {
  inbox: iconImages.inbox,
  drafts: iconImages.pencil,
  sent: iconImages.send,
  archive: iconImages.archive,
  junk: iconImages.junk,
  trash: iconImages.trash,
  folder: iconImages.folder,
};

// A folder's menu, by its kind: what is done with its messages, then with the folder itself.
function folderMenu(folder: MailFolder, actions: FolderActions): NonNullable<NavTreeItem['menu']> {
  const { kind } = folder;

  const own: readonly MenuItem[] = kind === 'folder'
    ? [
      { label: 'Rename', onSelect: () => actions.rename(folder) },
      { label: 'Delete', danger: true, onSelect: () => actions.remove(folder) },
    ]
    : [];

  const emptied: readonly MenuItem[] = kind === 'trash' || kind === 'junk'
    ? [{
      label: kind === 'trash' ? 'Empty trash' : 'Empty junk',
      danger: true,
      onSelect: () => actions.empty(folder),
    }]
    : [];

  return [
    { items: [{ label: 'Mark all as read', onSelect: () => actions.markAllRead(folder) }, ...emptied] },
    { items: [{ label: 'New folder', onSelect: () => actions.create(folder.account) }, ...own] },
  ];
}

// The folders under their accounts, each with the number of its unread messages; an account opens and closes.
function FolderTree({ accounts, folders, active, onSelect, actions }: FolderTreeProps) {
  const items = accounts.flatMap((account) =>
    folders
      .filter((folder) => folder.account === account.id)
      .map((folder): NavTreeItem => {
        const { id, name, kind, unread } = folder;

        return {
          id,
          label: name,
          href: '#organizer',
          icon: folderIcons[kind],
          group: account.name,
          menu: folderMenu(folder, actions),
          ...(unread === 0 ? {} : {
            badge: {
              text: String(unread),
              tone: 'info',
              label: `${unread} unread`,
            },
          }),
        };
      })
  );

  return (
    <nav className="organizer__tree" aria-label="Folders">
      <NavTree
        items={items}
        active={active}
        groupDisplay="collapsible"
        density="compact"
        onNavigate={onSelect}
      />
    </nav>
  );
}
