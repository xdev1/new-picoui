import type {
  Account,
  AccountPasswords,
  AccountSource,
  MailServer,
  SyncService,
} from '../../../picoui-demo-apps/src/main/organizer/domain/accounts.js';
import { newAccount } from '../../../picoui-demo-apps/src/main/organizer/domain/accounts.js';
import type {
  MailAccount,
  MailFolder,
  MailFolderKind,
  MailPerson,
  MailSource,
  MessageSummary,
} from '../../../picoui-demo-apps/src/main/organizer/domain/mail.js';
import type { AppHost } from '../../src/main/apps.js';

export { accountSourceOf, mailSourceOf };

/** A row of `organizer_accounts`. */
type AccountRow = {
  id: string;
  name: string;
  person: string;
  email: string;
  signature: string;
  is_default: boolean;
  mail_enabled: boolean;
  imap_host: string;
  imap_port: number | null;
  imap_security: MailServer['security'];
  imap_user: string;
  smtp_host: string;
  smtp_port: number | null;
  smtp_security: MailServer['security'];
  smtp_user: string;
};

/** A message of a list, as the gateway gives it. */
type GatewayMessage = {
  uid: number;
  subject: string;
  from: MailPerson;
  to: MailPerson[];
  /** The moment, an ISO text. */
  date: string;
  unread: boolean;
  starred: boolean;
  attachment: boolean;
};

/** A whole message, as the gateway gives it. */
type GatewayFullMessage = Omit<GatewayMessage, 'attachment'> & {
  cc: MailPerson[];
  text: string;
  html: string;
  attachments: { index: number; name: string; size: number }[];
};

type GatewayFolder = { path: string; name: string; kind: MailFolderKind; unread: number };

const ACCOUNT_COLUMNS = 'id, name, person, email, signature, is_default, mail_enabled, imap_host, imap_port, '
  + 'imap_security, imap_user, smtp_host, smtp_port, smtp_security, smtp_user';

/** Asks the gateway (`supabase/functions/organizer-mail/`), which speaks to the mail servers. */
async function askGateway<Answer>(host: AppHost, body: Record<string, unknown>): Promise<Answer> {
  const { data, error } = await host.supabase.functions.invoke('organizer-mail', { body });

  if (error) {
    // The gateway's own message, where it answered with one.
    const answer: { message?: string } | undefined = await error.context?.json?.().catch(() => undefined);

    throw new Error(answer?.message ?? 'The mail gateway cannot be reached.');
  }

  return data as Answer;
}

/** Rows of the accounts' table, or the error as the sources throw it. */
function rowsOf<Row>({ data, error }: { data: unknown; error: { message: string } | null }): Row[] {
  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as Row[];
}

const loadRows = async (host: AppHost) =>
  rowsOf<AccountRow>(
    await host.supabase
      .from('organizer_accounts')
      .select(ACCOUNT_COLUMNS)
      .eq('tenant_id', host.tenant.id)
      .order('is_default', { ascending: false })
      .order('created_at'),
  );

// --- The ids ---
//
// A folder's id is its account's id and its path on the server (`<account id>:<path>`), a message's its number
// in its folder and the folder's id (`<uid>@<folder id>`): the sources need no table to find them again.

const folderIdOf = (account: string, path: string) => `${account}:${path}`;

function folderPlaceOf(id: string): { account: string; folder: string } {
  const at = id.indexOf(':');

  return { account: id.slice(0, at), folder: id.slice(at + 1) };
}

function messagePlaceOf(id: string): { account: string; folder: string; uid: number } {
  const at = id.indexOf('@');

  return { ...folderPlaceOf(id.slice(at + 1)), uid: Number(id.slice(0, at)) };
}

/** Messages of one folder as the gateway names them. */
function placeOf(messages: readonly MessageSummary[]): { account: string; folder: string; uids: number[] } {
  const [first] = messages;

  if (first === undefined) {
    throw new Error('No message is chosen.');
  }

  return { ...folderPlaceOf(first.folder), uids: messages.map(({ id }) => messagePlaceOf(id).uid) };
}

async function base64Of(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';

  for (let at = 0; at < bytes.length; at += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  }

  return btoa(binary);
}

/** The mail of the user's accounts in the tenant, through the gateway. */
function mailSourceOf(host: AppHost): MailSource {
  /** A moment as the time on the user's clock (`2026-12-23T14:30`). */
  const clockOf = (moment: string) =>
    Temporal.Instant.from(moment).toZonedDateTimeISO(host.timeZone).toPlainDateTime().toString({
      smallestUnit: 'minute',
    });

  const summaryOf = (folder: string, message: Omit<GatewayMessage, 'attachment'>): Omit<
    MessageSummary,
    'hasAttachments'
  > => ({
    id: `${message.uid}@${folder}`,
    folder,
    subject: message.subject,
    from: message.from,
    to: message.to,
    date: clockOf(message.date),
    // The gateway reads only a message's head for a list.
    preview: '',
    unread: message.unread,
    starred: message.starred,
  });

  return {
    async accounts() {
      const rows = await loadRows(host);

      return rows
        .filter((row) => row.mail_enabled && row.imap_host !== '')
        .map(({ id, name, person, email, signature }): MailAccount => ({ id, name, person, email, signature }));
    },

    async folders(account) {
      const folders = await askGateway<GatewayFolder[]>(host, { op: 'folders', account: account.id });

      return folders.map(({ path, name, kind, unread }): MailFolder => ({
        id: folderIdOf(account.id, path),
        account: account.id,
        name,
        kind,
        unread,
      }));
    },

    async messages(folder, query) {
      const { messages, total } = await askGateway<{ messages: GatewayMessage[]; total: number }>(host, {
        op: 'messages',
        ...folderPlaceOf(folder.id),
        ...query,
      });

      return {
        messages: messages.map((message) => ({
          ...summaryOf(folder.id, message),
          hasAttachments: message.attachment,
        })),
        total,
      };
    },

    async message(summary) {
      const message = await askGateway<GatewayFullMessage>(host, { op: 'message', ...messagePlaceOf(summary.id) });

      return {
        ...summaryOf(summary.folder, message),
        hasAttachments: message.attachments.length > 0,
        cc: message.cc,
        text: message.text,
        html: message.html,
        attachments: message.attachments.map(({ index, name, size }) => ({ id: String(index), name, size })),
      };
    },

    attachment: (message, attachment) =>
      askGateway<Blob>(host, { op: 'attachment', ...messagePlaceOf(message.id), index: Number(attachment.id) }),

    async mark(messages, { unread, starred }) {
      await askGateway(host, {
        op: 'flags',
        ...placeOf(messages),
        ...(unread === undefined ? {} : { seen: !unread }),
        ...(starred === undefined ? {} : { flagged: starred }),
      });
    },

    async markAllRead(folder) {
      await askGateway(host, { op: 'flags', ...folderPlaceOf(folder.id), all: true, seen: true });
    },

    async move(messages, to) {
      await askGateway(host, { op: 'move', ...placeOf(messages), to: folderPlaceOf(to.id).folder });
    },

    async remove(messages) {
      await askGateway(host, { op: 'delete', ...placeOf(messages) });
    },

    async empty(folder) {
      await askGateway(host, { op: 'delete', ...folderPlaceOf(folder.id), all: true });
    },

    async send({ account, to, cc, bcc, subject, text, attachments, replyTo, forwardOf }) {
      const refOf = (message: MessageSummary | undefined) => {
        if (message === undefined) {
          return undefined;
        }

        const { folder, uid } = messagePlaceOf(message.id);

        return { folder, uid };
      };

      await askGateway(host, {
        op: 'send',
        account,
        to,
        cc,
        bcc,
        subject,
        text,
        attachments: await Promise.all(
          attachments.map(async (file) => ({ name: file.name, type: file.type, content: await base64Of(file) })),
        ),
        replyTo: refOf(replyTo),
        forwardOf: refOf(forwardOf),
      });
    },

    async createFolder(account, name) {
      await askGateway(host, { op: 'createFolder', account: account.id, path: name });
    },

    async renameFolder(folder, name) {
      await askGateway(host, { op: 'renameFolder', ...folderPlaceOf(folder.id), to: name });
    },

    async removeFolder(folder) {
      await askGateway(host, { op: 'deleteFolder', ...folderPlaceOf(folder.id) });
    },
  };
}

/** The user's accounts in the tenant: rows of `organizer_accounts`, their passwords only ever written. */
function accountSourceOf(host: AppHost): AccountSource {
  // Calendars and contacts are not kept yet: an account has only its mail.
  const noSync = (user: string): SyncService => ({ enabled: false, url: '', user, collections: [] });

  const accountOf = (row: AccountRow): Account => ({
    id: row.id,
    name: row.name,
    person: row.person,
    email: row.email,
    signature: row.signature,
    isDefault: row.is_default,
    mail: {
      enabled: row.mail_enabled,
      incoming: { host: row.imap_host, port: row.imap_port, security: row.imap_security, user: row.imap_user },
      outgoing: { host: row.smtp_host, port: row.smtp_port, security: row.smtp_security, user: row.smtp_user },
    },
    calendars: noSync(row.email),
    contacts: noSync(row.email),
  });

  return {
    services: ['mail'],

    accounts: async () => (await loadRows(host)).map(accountOf),

    async discover(person, email) {
      const { servers } = await askGateway<{ servers: { incoming: MailServer; outgoing: MailServer } | null }>(
        host,
        { op: 'discover', email },
      );
      const account = newAccount(person, email);

      return servers === null
        ? { account, found: false }
        : { account: { ...account, mail: { enabled: true, ...servers } }, found: true };
    },

    async save(account, passwords) {
      const { id, name, person, email, signature, isDefault, mail: { enabled, incoming, outgoing } } = account;

      rowsOf(
        await host.supabase.from('organizer_accounts').upsert({
          id,
          tenant_id: host.tenant.id,
          name,
          person,
          email,
          signature,
          is_default: isDefault,
          mail_enabled: enabled,
          imap_host: incoming.host,
          imap_port: incoming.port,
          imap_security: incoming.security,
          imap_user: incoming.user,
          smtp_host: outgoing.host,
          smtp_port: outgoing.port,
          smtp_security: outgoing.security,
          smtp_user: outgoing.user,
        }),
      );

      if (passwords.incoming !== undefined || passwords.outgoing !== undefined) {
        rowsOf(
          await host.supabase.rpc('organizer_set_account_passwords', {
            account: id,
            imap_password: passwords.incoming ?? null,
            smtp_password: passwords.outgoing ?? null,
          }),
        );
      }
    },

    async remove(account) {
      rowsOf(await host.supabase.from('organizer_accounts').delete().eq('id', account.id));
    },

    async test({ id, mail: { incoming, outgoing } }, passwords: AccountPasswords) {
      await askGateway(host, { op: 'test', account: id, incoming, outgoing, passwords });
    },
  };
}
