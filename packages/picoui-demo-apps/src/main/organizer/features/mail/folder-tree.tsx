import type { MenuItem, NavTreeItem } from 'picoui/react';
import { NavTree } from 'picoui/react';

import type { MailAccount, MailFolder, MailFolderKind, Message } from '../../domain/mail.js';
import { unreadCountOf } from '../../domain/mail.js';
import { iconImages } from '../../shared/icons.js';

export { FolderTree };

type FolderTreeProps = {
  accounts: readonly MailAccount[];
  folders: readonly MailFolder[];
  messages: readonly Message[];
  /** The chosen folder's id. */
  active: string;
  onSelect: (id: string) => void;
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
function folderMenu(kind: MailFolderKind): NonNullable<NavTreeItem['menu']> {
  const own: readonly MenuItem[] = kind === 'folder'
    ? [{ label: 'Rename' }, { label: 'Move' }, { label: 'Delete', danger: true }]
    : [];

  const emptied: readonly MenuItem[] = kind === 'trash' || kind === 'junk'
    ? [{ label: kind === 'trash' ? 'Empty trash' : 'Empty junk', danger: true }]
    : [];

  return [
    { items: [{ label: 'Mark all as read' }, ...emptied] },
    { items: [{ label: 'New folder' }, ...own] },
  ];
}

// The folders under their accounts, each with the number of its unread messages; an account opens and closes.
function FolderTree({ accounts, folders, messages, active, onSelect }: FolderTreeProps) {
  const items = accounts.flatMap((account) =>
    folders
      .filter((folder) => folder.account === account.id)
      .map(({ id, name, kind }): NavTreeItem => {
        const unread = unreadCountOf(messages, id);

        return {
          id,
          label: name,
          href: '#organizer',
          icon: folderIcons[kind],
          group: account.name,
          menu: folderMenu(kind),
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
