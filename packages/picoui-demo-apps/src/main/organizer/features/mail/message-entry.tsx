import type { ListDetailItem } from 'picoui/react';

import type { Message } from '../../domain/mail.js';
import { messageTimeText } from '../../shared/format.js';
import { appIcons } from '../../shared/icons.js';

export { messageItem };

/** A message as an entry of the list; `today`: today's date (`2026-12-23`). */
const messageItem = (message: Message, today: string): ListDetailItem => ({
  id: message.id,
  label: message.from.name,
  description: message.subject,
  detail: messageTimeText(message.date, today),
  marked: message.unread === true,
  content: <MessageEntry message={message} today={today} />,
  menu: [
    { label: message.unread === true ? 'Mark as read' : 'Mark as unread' },
    { label: 'Archive' },
    { label: 'Delete', danger: true },
  ],
});

type MessageEntryProps = {
  message: Message;
  today: string;
};

// Who wrote it and when, its subject with its marks, the start of its text.
function MessageEntry({ message, today }: MessageEntryProps) {
  const { from, subject, body, date, unread, starred, attachments } = message;

  return (
    <span className="organizer__entry">
      <span className="organizer__row">
        <span className="organizer__ellipsis" data-unread={unread}>{from.name}</span>
        <span className="organizer__muted">{messageTimeText(date, today)}</span>
      </span>
      <span className="organizer__row">
        <span className="organizer__ellipsis" data-unread={unread}>{subject}</span>
        <span className="organizer__marks">
          {attachments !== undefined && appIcons.attachment}
          {starred === true && <span className="organizer__star">{appIcons.star}</span>}
        </span>
      </span>
      <span className="organizer__ellipsis organizer__muted">{body.slice(1).join(' ')}</span>
    </span>
  );
}
