export type { Attachment, MailAccount, MailFolder, MailFolderKind, MailPerson, Message, MessageFilter };
export { messagesOf, unreadCountOf };

type MailAccount = {
  id: string;
  name: string;
};

type MailFolderKind = 'inbox' | 'drafts' | 'sent' | 'archive' | 'junk' | 'trash' | 'folder';

/** A folder of an account; those the user made themselves are of the kind `folder`. */
type MailFolder = {
  id: string;
  account: string;
  name: string;
  kind: MailFolderKind;
};

type MailPerson = {
  name: string;
  email: string;
};

type Attachment = {
  name: string;
  /** In bytes. */
  size: number;
};

type Message = {
  id: string;
  folder: string;
  subject: string;
  from: MailPerson;
  to: readonly MailPerson[];
  /** The time on the clock (`2026-12-23T14:30`). */
  date: string;
  /** The text, a paragraph each. */
  body: readonly string[];
  attachments?: readonly Attachment[];
  unread?: boolean;
  starred?: boolean;
};

/** Which messages of a folder show. */
type MessageFilter = 'all' | 'unread' | 'starred';

/** The messages of a folder that fit the filter and have the text in them, the newest first. */
function messagesOf(
  messages: readonly Message[],
  folder: string,
  filter: MessageFilter,
  text: string,
): readonly Message[] {
  const searched = text.trim().toLowerCase();

  return messages
    .filter((message) => message.folder === folder)
    .filter((message) => filter === 'all' || message[filter] === true)
    .filter(({ subject, from, body }) => [subject, from.name, ...body].join('\n').toLowerCase().includes(searched))
    .toSorted((one, other) => other.date.localeCompare(one.date));
}

const unreadCountOf = (messages: readonly Message[], folder: string) =>
  messages.filter((message) => message.folder === folder && message.unread === true).length;
