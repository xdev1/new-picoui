import type { ListDetailItem, MenuItem } from 'picoui/react';

import type { MessageSummary } from '../../domain/mail.js';
import { messageTimeText } from '../../shared/format.js';
import { appIcons } from '../../shared/icons.js';

export type { MessageActions };
export { messageItem };

/** What is done with a message; one that is not possible where the message is is left out. */
type MessageActions = {
  markUnread: (message: MessageSummary, unread: boolean) => void;
  star: (message: MessageSummary, starred: boolean) => void;
  archive?: (message: MessageSummary) => void;
  junk?: (message: MessageSummary) => void;
  /** Into the trash, or for good where there is none or the message is in it. */
  remove: (message: MessageSummary) => void;
};

/** A message as an entry of the list; `today`: today's date (`2026-12-23`). */
function messageItem(message: MessageSummary, today: string, actions: MessageActions): ListDetailItem {
  const { archive } = actions;
  const archived: readonly MenuItem[] = archive === undefined
    ? []
    : [{ label: 'Archive', onSelect: () => archive(message) }];

  return {
    id: message.id,
    label: message.from.name,
    description: message.subject,
    detail: messageTimeText(message.date, today),
    marked: message.unread,
    content: <MessageEntry message={message} today={today} />,
    menu: [
      {
        label: message.unread ? 'Mark as read' : 'Mark as unread',
        onSelect: () => actions.markUnread(message, !message.unread),
      },
      {
        label: message.starred ? 'Remove star' : 'Add star',
        onSelect: () => actions.star(message, !message.starred),
      },
      ...archived,
      { label: 'Delete', danger: true, onSelect: () => actions.remove(message) },
    ],
  };
}

type MessageEntryProps = {
  message: MessageSummary;
  today: string;
};

// Who wrote it and when, its subject with its marks, the start of its text where it is known.
function MessageEntry({ message, today }: MessageEntryProps) {
  const { from, subject, preview, date, unread, starred, hasAttachments } = message;

  return (
    <span className="organizer__entry">
      <span className="organizer__row">
        <span className="organizer__ellipsis" data-unread={unread || undefined}>{from.name}</span>
        <span className="organizer__muted">{messageTimeText(date, today)}</span>
      </span>
      <span className="organizer__row">
        <span className="organizer__ellipsis" data-unread={unread || undefined}>
          {subject === '' ? '(No subject)' : subject}
        </span>
        <span className="organizer__marks">
          {hasAttachments && appIcons.attachment}
          {starred && <span className="organizer__star">{appIcons.star}</span>}
        </span>
      </span>
      {preview !== '' && <span className="organizer__ellipsis organizer__muted">{preview}</span>}
    </span>
  );
}
