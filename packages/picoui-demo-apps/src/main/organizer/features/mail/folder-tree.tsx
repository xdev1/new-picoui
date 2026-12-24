import type { NavTreeItem } from 'picoui/react';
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

// The folders under their accounts, each with the number of its unread messages.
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
      <NavTree items={items} active={active} density="compact" onNavigate={onSelect} />
    </nav>
  );
}
