import type { MailFolder, MailSource, Message, MessageSummary } from '../domain/mail.js';
import type { SampleFolder, SampleMessage } from './mail-data.js';
import { accounts, folders as sampleFolders, messages as sampleMessages } from './mail-data.js';

export { createSampleMailSource };

/** The start of a made-up message's text, after its greeting. */
const previewOf = ({ body }: SampleMessage) => body.slice(1).join(' ');

const summaryOf = (message: SampleMessage): MessageSummary => ({
  id: message.id,
  folder: message.folder,
  subject: message.subject,
  from: message.from,
  to: message.to,
  date: message.date,
  preview: previewOf(message),
  unread: message.unread === true,
  starred: message.starred === true,
  hasAttachments: message.attachments !== undefined,
});

/**
 * The made-up mail as a source: everything is done in the page's memory, so a sent message is in "Sent" and a
 * deleted one in the trash until the page is loaded again. Nothing reaches a server.
 */
function createSampleMailSource(): MailSource {
  let folders: readonly SampleFolder[] = sampleFolders;
  let messages: readonly SampleMessage[] = sampleMessages;

  const idsOf = (changed: readonly MessageSummary[]) => new Set(changed.map(({ id }) => id));
  const change = (ids: ReadonlySet<string>, changed: (message: SampleMessage) => SampleMessage) => {
    messages = messages.map((message) => (ids.has(message.id) ? changed(message) : message));
  };

  return {
    accounts: async () => accounts,

    folders: async (account) =>
      folders
        .filter((folder) => folder.account === account.id)
        .map((folder): MailFolder => ({
          ...folder,
          unread: messages.filter((message) => message.folder === folder.id && message.unread === true).length,
        })),

    async messages(folder, { filter, text, page, pageSize }) {
      const searched = text.trim().toLowerCase();

      const found = messages
        .filter((message) => message.folder === folder.id)
        .filter((message) => filter === 'all' || message[filter] === true)
        .filter(({ subject, from, body }) => [subject, from.name, ...body].join('\n').toLowerCase().includes(searched))
        .toSorted((one, other) => other.date.localeCompare(one.date));

      return { messages: found.slice((page - 1) * pageSize, page * pageSize).map(summaryOf), total: found.length };
    },

    async message(summary) {
      const message = messages.find(({ id }) => id === summary.id);

      if (message === undefined) {
        throw new Error('The folder has no such message.');
      }

      change(new Set([message.id]), (read) => ({ ...read, unread: false }));

      return {
        ...summaryOf(message),
        unread: false,
        cc: [],
        text: message.body.join('\n\n'),
        html: message.html ?? '',
        attachments: (message.attachments ?? []).map(({ name, size }) => ({ id: name, name, size })),
      } satisfies Message;
    },

    // A made-up file has no content: its name stands for it.
    attachment: async (_message, attachment) => new Blob([`${attachment.name}\n`], { type: 'text/plain' }),

    async mark(marked, { unread, starred }) {
      change(idsOf(marked), (message) => ({
        ...message,
        ...(unread === undefined ? {} : { unread }),
        ...(starred === undefined ? {} : { starred }),
      }));
    },

    async markAllRead(folder) {
      messages = messages.map((message) => (message.folder === folder.id ? { ...message, unread: false } : message));
    },

    async move(moved, to) {
      change(idsOf(moved), (message) => ({ ...message, folder: to.id }));
    },

    async remove(removed) {
      const ids = idsOf(removed);

      messages = messages.filter(({ id }) => !ids.has(id));
    },

    async empty(folder) {
      messages = messages.filter((message) => message.folder !== folder.id);
    },

    async send({ account, to, cc, subject, html, text, attachments, forwardOf }) {
      const sender = accounts.find(({ id }) => id === account);
      const passedOn = messages.find(({ id }) => id === forwardOf?.id)?.attachments ?? [];
      const files = [...passedOn, ...attachments.map(({ name, size }) => ({ name, size }))];

      messages = [...messages, {
        id: crypto.randomUUID(),
        folder: `${account}-sent`,
        subject,
        from: { name: sender?.person ?? '', email: sender?.email ?? '' },
        to: [...to, ...cc],
        date: Temporal.Now.plainDateTimeISO().toString({ smallestUnit: 'minute' }),
        // The first paragraph is the greeting, which a list leaves out.
        body: ['', ...text.trim().split(/\n{2,}/)],
        ...(html === '' ? {} : { html }),
        ...(files.length === 0 ? {} : { attachments: files }),
      }];
    },

    async createFolder(account, name) {
      if (folders.some((folder) => folder.account === account.id && folder.name === name)) {
        throw new Error(`A folder "${name}" exists already.`);
      }

      folders = [...folders, { id: crypto.randomUUID(), account: account.id, name, kind: 'folder' }];
    },

    async renameFolder(folder, name) {
      folders = folders.map((each) => (each.id === folder.id ? { ...each, name } : each));
    },

    async removeFolder(folder) {
      folders = folders.filter(({ id }) => id !== folder.id);
      messages = messages.filter((message) => message.folder !== folder.id);
    },
  };
}
