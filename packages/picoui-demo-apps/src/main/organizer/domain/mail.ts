export type {
  Attachment,
  MailAccount,
  MailDraft,
  MailFolder,
  MailFolderKind,
  MailPerson,
  MailSource,
  Message,
  MessageChange,
  MessageFilter,
  MessagePage,
  MessageQuery,
  MessageSummary,
};
export { emptyDraft, folderOfKind, forwardOf, peopleOf, peopleText, replyTo };

/** An account that mail is read and written with. */
type MailAccount = {
  id: string;
  name: string;
  /** The user's name as the recipients see it. */
  person: string;
  email: string;
  signature: string;
};

type MailFolderKind = 'inbox' | 'drafts' | 'sent' | 'archive' | 'junk' | 'trash' | 'folder';

/** A folder of an account; those the user made themselves are of the kind `folder`. */
type MailFolder = {
  id: string;
  account: string;
  name: string;
  kind: MailFolderKind;
  /** How many of its messages are unread. */
  unread: number;
};

type MailPerson = {
  name: string;
  email: string;
};

type Attachment = {
  id: string;
  name: string;
  /** In bytes. */
  size: number;
};

/** A message as a list shows it. */
type MessageSummary = {
  id: string;
  folder: string;
  subject: string;
  from: MailPerson;
  to: readonly MailPerson[];
  /** The time on the user's clock (`2026-12-23T14:30`). */
  date: string;
  /** The start of its text; `''`: not known without reading it. */
  preview: string;
  unread: boolean;
  starred: boolean;
  hasAttachments: boolean;
};

/** A whole message. */
type Message = MessageSummary & {
  cc: readonly MailPerson[];
  /** Its text, lines and all. */
  text: string;
  /** Its markup, as its sender wrote it: never put into the page as it is. `''`: only text. */
  html: string;
  attachments: readonly Attachment[];
};

/** Which messages of a folder show. */
type MessageFilter = 'all' | 'unread' | 'starred';

/** The messages of a folder to show: a page (from 1 on) of those that fit the filter and have the text. */
type MessageQuery = {
  filter: MessageFilter;
  text: string;
  page: number;
  pageSize: number;
};

/** A page of the messages that were asked for, the newest first, and how many there are on all pages. */
type MessagePage = {
  messages: readonly MessageSummary[];
  total: number;
};

/** What changes of messages; a key left out stays. */
type MessageChange = {
  unread?: boolean;
  starred?: boolean;
};

/** A message to send. */
type MailDraft = {
  /** The id of the account that sends it. */
  account: string;
  to: readonly MailPerson[];
  cc: readonly MailPerson[];
  bcc: readonly MailPerson[];
  subject: string;
  /** Its markup, as the editor gives it; `''`: nothing written. */
  html: string;
  /** The same without markup, for a reader that shows none: made of the markup when the message is sent. */
  text: string;
  attachments: readonly File[];
  /** The message it answers. */
  replyTo?: MessageSummary;
  /** The message it passes on, whose attachments are sent along. */
  forwardOf?: MessageSummary;
};

/**
 * Where the mail is: the accounts' folders and their messages, and what is done with them. The app's host gives
 * it; a function that fails rejects with an `Error` whose message is for the user.
 */
type MailSource = {
  accounts(): Promise<readonly MailAccount[]>;
  folders(account: MailAccount): Promise<readonly MailFolder[]>;
  messages(folder: MailFolder, query: MessageQuery): Promise<MessagePage>;
  /** The whole message; reading it marks it as read. */
  message(summary: MessageSummary): Promise<Message>;
  attachment(message: Message, attachment: Attachment): Promise<Blob>;
  /** Messages of one folder. */
  mark(messages: readonly MessageSummary[], change: MessageChange): Promise<void>;
  markAllRead(folder: MailFolder): Promise<void>;
  /** Messages of one folder, into another one of their account. */
  move(messages: readonly MessageSummary[], to: MailFolder): Promise<void>;
  /** For good. */
  remove(messages: readonly MessageSummary[]): Promise<void>;
  /** Removes every message of the folder, for good. */
  empty(folder: MailFolder): Promise<void>;
  send(draft: MailDraft): Promise<void>;
  createFolder(account: MailAccount, name: string): Promise<void>;
  renameFolder(folder: MailFolder, name: string): Promise<void>;
  removeFolder(folder: MailFolder): Promise<void>;
};

/** An account's folder of a kind, e.g. its trash. */
const folderOfKind = (folders: readonly MailFolder[], account: string, kind: MailFolderKind) =>
  folders.find((folder) => folder.account === account && folder.kind === kind);

/** People as a field shows them: `Anna Berger <anna@example.com>, david@example.com`. */
const peopleText = (people: readonly MailPerson[]) =>
  people.map(({ name, email }) => (name === '' || name === email ? email : `${name} <${email}>`)).join(', ');

/** The people of such a text, separated by commas or semicolons; `null`: one of them is no address. */
function peopleOf(text: string): readonly MailPerson[] | null {
  const people = text
    .split(/[,;]/)
    .map((part) => part.trim())
    .filter((part) => part !== '')
    .map((part): MailPerson => {
      const [, name = '', email = part] = /^(.*)<([^<>]+)>$/.exec(part) ?? [];

      return { name: name.trim().replace(/^"(.*)"$/, '$1'), email: email.trim() };
    });

  return people.every(({ email }) => /^[^\s@<>]+@[^\s@<>]+$/.test(email)) ? people : null;
}

const prefixed = (prefix: string, subject: string) =>
  subject.toLowerCase().startsWith(`${prefix.toLowerCase()}:`) ? subject : `${prefix}: ${subject}`;

const escaped = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** A plain text as markup: a paragraph each, its lines kept. */
const paragraphsOf = (text: string) =>
  text
    .trim()
    .split(/\n{2,}/)
    .filter((paragraph) => paragraph !== '')
    .map((paragraph) => `<p>${escaped(paragraph).replaceAll('\n', '<br>')}</p>`)
    .join('');

/** A draft's markup: an empty line to write in, the account's signature, then what the message brings along. */
const signed = (html: string, { signature }: MailAccount) => `<p></p>${paragraphsOf(signature)}${html}`;

/** The answer to a message, to its sender or (`all`) also to everybody else it went to; `when`: its date as text. */
/** A message that is not written yet, to the given people. */
const emptyDraft = ({ id, signature }: MailAccount, to: readonly MailPerson[] = []): MailDraft => ({
  account: id,
  to,
  cc: [],
  bcc: [],
  subject: '',
  html: signature === '' ? '' : `<p></p>${paragraphsOf(signature)}`,
  text: '',
  attachments: [],
});

function replyTo(message: Message, account: MailAccount, all: boolean, when: string): MailDraft {
  const others = [...message.to, ...message.cc].filter(({ email }) =>
    email.toLowerCase() !== account.email.toLowerCase() && email.toLowerCase() !== message.from.email.toLowerCase()
  );
  const head = `On ${when}, ${message.from.name} wrote:`;

  return {
    account: account.id,
    to: [message.from],
    cc: all ? others : [],
    bcc: [],
    subject: prefixed('Re', message.subject),
    // The answered message's text, not its markup: a quote the editor shows whole and the user can cut.
    html: signed(`<p>${escaped(head)}</p><blockquote>${paragraphsOf(message.text)}</blockquote>`, account),
    text: '',
    attachments: [],
    replyTo: message,
  };
}

/** A message passed on to somebody else, with its attachments; `when`: its date as text. */
function forwardOf(message: Message, account: MailAccount, when: string): MailDraft {
  const head = [
    '-------- Forwarded message --------',
    `From: ${peopleText([message.from])}`,
    `Date: ${when}`,
    `Subject: ${message.subject}`,
    `To: ${peopleText(message.to)}`,
  ].join('\n');

  return {
    account: account.id,
    to: [],
    cc: [],
    bcc: [],
    subject: prefixed('Fwd', message.subject),
    html: signed(`${paragraphsOf(head)}${paragraphsOf(message.text)}`, account),
    text: '',
    attachments: [],
    forwardOf: message,
  };
}
