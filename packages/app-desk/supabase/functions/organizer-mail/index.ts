// The gateway of the app "Organizer" to its users' mail servers: the browser asks it, and it speaks IMAP (the folders
// and the messages) and SMTP (sending) with an account's passwords, which never leave the server.
//
// One request per operation: `POST /functions/v1/organizer-mail` with the user's token and a JSON body,
// `{ op, account, … }`; `account` is the id of a row of `organizer_accounts`. It answers JSON, `attachment` a file's
// content. A connection lasts one request: nothing stays open, so nothing is pushed to the browser.
// - `folders`, `messages` (`folder`, `page`, `pageSize`, `text`, `filter`), `message` (`folder`, `uid`), `attachment` (also
//   `index`): reading.
// - `flags` (`folder`, `uids` or `all`, `seen`, `flagged`), `move` (`folder`, `uids`, `to`), `delete` (`folder`,
//   `uids` or `all`): the messages. `createFolder` (`path`), `renameFolder` (`folder`, `to`), `deleteFolder`.
// - `send` (`to`, `cc`, `bcc`, `subject`, `html`, `text`, `attachments`, `replyTo` or `forwardOf`: `{ folder, uid }`).
// - `test` (`incoming`, `outgoing`, `passwords`; without `account` for one not saved yet), `discover` (`email`).
//
// The database is asked by its REST API; the mail libraries are npm's.

import { ImapFlow } from 'npm:imapflow@1';
import nodemailer from 'npm:nodemailer@7';
import MailComposer from 'npm:nodemailer@7/lib/mail-composer/index.js';
import PostalMime from 'npm:postal-mime@2';

type Security = 'tls' | 'starttls' | 'none';
type Server = { host: string; port: number | null; security: Security; user: string };
type Person = { name: string; email: string };
type MessageRef = { folder: string; uid: number };

type AccountRow = {
  id: string;
  person: string;
  email: string;
  imap_host: string;
  imap_port: number | null;
  imap_security: Security;
  imap_user: string;
  smtp_host: string;
  smtp_port: number | null;
  smtp_security: Security;
  smtp_user: string;
};

type SecretRow = { imap_password: string; smtp_password: string };

/** An account as the operations need it: who writes, the two servers and their passwords. */
type Account = {
  person: string;
  email: string;
  incoming: Server;
  outgoing: Server;
  passwords: { incoming: string; outgoing: string };
};

// deno-lint-ignore no-explicit-any
type Json = any;

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

/** Certificate authorities besides the system's, as PEM: for a mail server with a certificate of its own. */
const EXTRA_CA = Deno.env.get('ORGANIZER_MAIL_CA') ?? '';

/** How long a mail server may take to answer, in milliseconds. */
const SERVER_TIMEOUT = 20_000;

/** How many messages a list has when the request names no number, and at most. */
const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 500;

const DEFAULT_PORTS = {
  incoming: { tls: 993, starttls: 143, none: 143 },
  outgoing: { tls: 465, starttls: 587, none: 25 },
} as const;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/** An error whose message is for the user, with the HTTP status of the answer. */
class GatewayError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

function json(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

/** Rows of a table by the database's REST API, with the given token: the user's (its rules) or the service's. */
async function rowsOf<Row>(query: string, authorization: string, key: string): Promise<Row[]> {
  const answer = await fetch(`${SUPABASE_URL}/rest/v1/${query}`, {
    headers: { Authorization: authorization, apikey: key },
  });

  if (answer.status === 401) {
    throw new GatewayError('You are not signed in.', 401);
  }

  if (!answer.ok) {
    throw new Error(`The database answers ${answer.status}: ${await answer.text()}`);
  }

  return await answer.json();
}

// --- What a request says ---

function textOf(value: unknown, what: string, needed = true): string {
  if (typeof value !== 'string' || (needed && value.trim() === '')) {
    if (value === undefined && !needed) {
      return '';
    }

    throw new GatewayError(`The request has no ${what}.`);
  }

  return value;
}

function uidsOf(value: unknown): number[] {
  if (!Array.isArray(value) || value.length === 0 || !value.every((uid) => Number.isInteger(uid) && uid > 0)) {
    throw new GatewayError('The request names no messages.');
  }

  return value;
}

function refOf(value: Json): MessageRef {
  return { folder: textOf(value?.folder, 'folder'), uid: uidsOf([value?.uid])[0]! };
}

function serverOf(value: Json, what: string): Server {
  const security = value?.security;
  const port = value?.port ?? null;

  if (!['tls', 'starttls', 'none'].includes(security) || (port !== null && !(Number.isInteger(port) && port > 0))) {
    throw new GatewayError(`The request has no ${what}.`);
  }

  return { host: textOf(value.host, what), port, security, user: textOf(value.user, 'user name', false) };
}

function peopleOf(value: unknown): Person[] {
  if (value === undefined) {
    return [];
  }

  if (!Array.isArray(value) || !value.every((one) => typeof one?.email === 'string' && /^\S+@\S+$/.test(one.email))) {
    throw new GatewayError('A recipient is no email address.');
  }

  return value.map(({ name, email }) => ({ name: typeof name === 'string' ? name : '', email }));
}

// --- The mail servers ---

const tlsOptions = EXTRA_CA === '' ? {} : { tls: { ca: [EXTRA_CA] } };

/** The errors' codes of a server that was not reached. */
const unreachableCodes = ['ENOTFOUND', 'EDNS', 'ECONNREFUSED', 'ETIMEDOUT', 'ESOCKET', 'ECONNECTION', 'NoConnection'];

/** What went wrong with a mail server, as a message for the user. */
function serverError(error: Json, what: 'incoming' | 'outgoing'): GatewayError {
  if (error instanceof GatewayError) {
    return error;
  }

  const server = what === 'incoming' ? 'The incoming mail server (IMAP)' : 'The outgoing mail server (SMTP)';
  const said = String(error?.responseText ?? error?.response ?? error?.message ?? '').trim();

  console.error(error);

  if (error?.authenticationFailed === true || error?.code === 'EAUTH') {
    return new GatewayError(`${server} refuses the user name or the password.`, 502);
  }

  if (unreachableCodes.includes(error?.code)) {
    return new GatewayError(`${server} does not answer${said === '' ? '' : ` (${said})`}.`, 502);
  }

  return new GatewayError(`${server} answers with an error${said === '' ? '' : `: ${said}`}`, 502);
}

/** Runs something with a signed-in IMAP connection, which ends with it. */
async function withImap<Result>(account: Account, run: (client: Json) => Promise<Result>): Promise<Result> {
  const { host, port, security, user } = account.incoming;

  if (host === '') {
    throw new GatewayError('The account has no incoming mail server.');
  }

  const client = new ImapFlow({
    host,
    port: port ?? DEFAULT_PORTS.incoming[security],
    secure: security === 'tls',
    // `true`: only encrypted; `false`: never.
    doSTARTTLS: security === 'starttls' ? true : security === 'none' ? false : undefined,
    auth: { user, pass: account.passwords.incoming },
    logger: false,
    connectionTimeout: SERVER_TIMEOUT,
    greetingTimeout: SERVER_TIMEOUT,
    socketTimeout: SERVER_TIMEOUT,
    ...tlsOptions,
  });

  // A connection that breaks tells it by an event, which nobody else hears: the running command fails anyway.
  client.on('error', () => {});

  try {
    await client.connect();

    return await run(client);
  } catch (error) {
    throw serverError(error, 'incoming');
  } finally {
    await client.logout().catch(() => client.close());
  }
}

/** Runs something in a folder of the connection. */
async function inFolder<Result>(client: Json, folder: string, run: () => Promise<Result>): Promise<Result> {
  const lock = await client.getMailboxLock(folder);

  try {
    return await run();
  } finally {
    lock.release();
  }
}

function smtpOf(account: Account): Json {
  const { host, port, security, user } = account.outgoing;

  if (host === '') {
    throw new GatewayError('The account has no outgoing mail server.');
  }

  return nodemailer.createTransport({
    host,
    port: port ?? DEFAULT_PORTS.outgoing[security],
    secure: security === 'tls',
    requireTLS: security === 'starttls',
    ignoreTLS: security === 'none',
    ...(user === '' ? {} : { auth: { user, pass: account.passwords.outgoing } }),
    connectionTimeout: SERVER_TIMEOUT,
    greetingTimeout: SERVER_TIMEOUT,
    socketTimeout: SERVER_TIMEOUT,
    ...tlsOptions,
  });
}

// --- Folders ---

const specialKinds: Readonly<Record<string, string>> = {
  '\\Inbox': 'inbox',
  '\\Drafts': 'drafts',
  '\\Sent': 'sent',
  '\\Archive': 'archive',
  '\\Junk': 'junk',
  '\\Trash': 'trash',
};

// For a server that does not say what its folders are for (no SPECIAL-USE): the usual names.
const namedKinds: readonly [RegExp, string][] = [
  [/^(drafts?|entwürfe)$/i, 'drafts'],
  [/^(sent|sent (items|messages|mail)|gesendet|gesendete (objekte|elemente))$/i, 'sent'],
  [/^(archive?s?|archiv)$/i, 'archive'],
  [/^(junk|spam|junk[- ]e-?mail)$/i, 'junk'],
  [/^(trash|deleted (items|messages)|papierkorb|gelöschte (objekte|elemente))$/i, 'trash'],
];

const kindOrder = ['inbox', 'drafts', 'sent', 'archive', 'junk', 'trash', 'folder'];

function kindOf(box: Json): string {
  if (box.path.toUpperCase() === 'INBOX') {
    return 'inbox';
  }

  return specialKinds[box.specialUse] ?? namedKinds.find(([name]) => name.test(box.name))?.[1] ?? 'folder';
}

/** The account's folders that hold messages, the standard ones first, each kind once. */
async function foldersOf(client: Json) {
  const boxes: Json[] = await client.list({ statusQuery: { messages: true, unseen: true } });
  const taken = new Set<string>();

  return boxes
    .filter((box) => !box.flags?.has('\\Noselect') && !box.flags?.has('\\NonExistent'))
    .map((box) => ({ box, kind: kindOf(box) }))
    // A folder the server marks first: its kind is the server's, not a name's.
    .sort((one, other) => Number(other.box.specialUse !== undefined) - Number(one.box.specialUse !== undefined))
    .map(({ box, kind }) => {
      const own = kind !== 'folder' && taken.has(kind) ? 'folder' : kind;

      taken.add(own);

      return {
        path: box.path as string,
        // A folder in a folder is named by its whole path.
        name: own === 'inbox' ? 'Inbox' : box.path.split(box.delimiter || '/').join(' / '),
        kind: own,
        unread: Number(box.status?.unseen ?? 0),
        total: Number(box.status?.messages ?? 0),
      };
    })
    .sort((one, other) =>
      kindOrder.indexOf(one.kind) - kindOrder.indexOf(other.kind) || one.name.localeCompare(other.name)
    );
}

// --- Messages ---

const personOf = (address: Json): Person => ({
  name: address?.name || address?.address || '',
  email: address?.address ?? '',
});

/** Whether a message's structure has a part that is a file. */
function hasAttachment(node: Json): boolean {
  if (!node) {
    return false;
  }

  if (node.childNodes) {
    return node.childNodes.some(hasAttachment);
  }

  const name = node.dispositionParameters?.filename ?? node.parameters?.name;

  return node.disposition === 'attachment' || (!String(node.type).startsWith('text/') && Boolean(name));
}

/** A page (from 1 on) of a folder's messages, the newest first; `total`: how many fit the search, on all pages. */
async function messagesOf(client: Json, folder: string, body: Json) {
  const size = Math.min(Math.max(Math.trunc(Number(body.pageSize)) || DEFAULT_PAGE_SIZE, 1), MAX_PAGE_SIZE);
  // How many newer messages the pages before have.
  const skipped = (Math.max(Math.trunc(Number(body.page)) || 1, 1) - 1) * size;
  const text = textOf(body.text, 'text', false).trim();
  const filter = body.filter ?? 'all';

  return await inFolder(client, folder, async () => {
    const exists: number = client.mailbox.exists;
    const searched = text !== '' || filter !== 'all';
    const last = exists - skipped;
    let range = last < 1 ? '' : `${Math.max(1, last - size + 1)}:${last}`;
    let total = exists;

    if (searched) {
      const found: number[] = await client.search({
        ...(filter === 'unread' ? { seen: false } : {}),
        ...(filter === 'starred' ? { flagged: true } : {}),
        ...(text === '' ? {} : { or: [{ subject: text }, { from: text }, { body: text }] }),
      }, { uid: true }) || [];

      total = found.length;
      range = found.slice(Math.max(0, total - skipped - size), Math.max(0, total - skipped)).join(',');
    }

    const messages = [];

    if (range !== '') {
      const query = { uid: true, envelope: true, flags: true, bodyStructure: true, internalDate: true };

      for await (const message of client.fetch(range, query, { uid: searched })) {
        const { envelope } = message;

        messages.push({
          uid: message.uid as number,
          subject: envelope?.subject ?? '',
          from: personOf(envelope?.from?.[0]),
          to: (envelope?.to ?? []).map(personOf),
          date: new Date(envelope?.date ?? message.internalDate).toISOString(),
          unread: !message.flags?.has('\\Seen'),
          starred: Boolean(message.flags?.has('\\Flagged')),
          attachment: hasAttachment(message.bodyStructure),
        });
      }
    }

    return { messages: messages.sort((one, other) => other.date.localeCompare(one.date)), total };
  });
}

function base64Of(content: ArrayBuffer | Uint8Array | string): string {
  const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : new Uint8Array(content);
  let binary = '';

  for (let at = 0; at < bytes.length; at += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  }

  return btoa(binary);
}

const sizeOf = (content: ArrayBuffer | string) => typeof content === 'string' ? content.length : content.byteLength;

/** The text of a message that has only HTML: its lines, without the markup. */
function plainOf(html: string): string {
  const entities: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', nbsp: ' ' };

  return html
    .replace(/<(style|script|head)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|li|h[1-6]|blockquote)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&(\w+);/g, (whole, name) => entities[name] ?? whole)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** A message as its server has it, read into its parts. */
async function parsedOf(client: Json, uid: number): Promise<{ mail: Json; source: Uint8Array; flags: Set<string> }> {
  const message = await client.fetchOne(String(uid), { uid: true, source: true, flags: true }, { uid: true });

  if (!message?.source) {
    throw new GatewayError('The folder has no such message.', 404);
  }

  return { mail: await PostalMime.parse(message.source), source: message.source, flags: message.flags ?? new Set() };
}

/** A whole message; reading it marks it as read. */
async function messageOf(client: Json, { folder, uid }: MessageRef) {
  return await inFolder(client, folder, async () => {
    const { mail, flags } = await parsedOf(client, uid);
    const attachments: Json[] = mail.attachments ?? [];
    let html: string = mail.html ?? '';

    // A picture of the message itself is put into its markup, so the browser asks nobody for it.
    for (const { contentId, mimeType, content } of attachments) {
      const id = String(contentId ?? '').replace(/^<|>$/g, '');

      if (id !== '' && html.includes(`cid:${id}`)) {
        html = html.replaceAll(`cid:${id}`, `data:${mimeType};base64,${base64Of(content)}`);
      }
    }

    if (!flags.has('\\Seen')) {
      await client.messageFlagsAdd(String(uid), ['\\Seen'], { uid: true });
    }

    return {
      uid,
      subject: mail.subject ?? '',
      from: personOf(mail.from),
      to: (mail.to ?? []).map(personOf),
      cc: (mail.cc ?? []).map(personOf),
      date: new Date(mail.date ?? Date.now()).toISOString(),
      text: mail.text ?? plainOf(html),
      html,
      unread: false,
      starred: flags.has('\\Flagged'),
      attachments: attachments
        .map(({ filename, content, disposition, related }, index) => ({
          index,
          name: filename || `attachment-${index + 1}`,
          size: sizeOf(content),
          shown: disposition === 'inline' && related === true,
        }))
        // Not the pictures the message shows itself.
        .filter(({ shown }) => !shown)
        .map(({ index, name, size }) => ({ index, name, size })),
    };
  });
}

async function attachmentOf(client: Json, ref: MessageRef, index: unknown): Promise<Response> {
  const attachment = await inFolder(client, ref.folder, async () => {
    const { mail } = await parsedOf(client, ref.uid);

    return mail.attachments?.[Number(index)];
  });

  if (!attachment) {
    throw new GatewayError('The message has no such attachment.', 404);
  }

  // Always a download, never shown by the browser itself.
  return new Response(attachment.content, { headers: { ...corsHeaders, 'Content-Type': 'application/octet-stream' } });
}

/** The messages a change is for: the given ones, or with `all` every one of the folder. */
const rangeOf = (body: Json) =>
  body.all === true ? { range: '1:*', uid: false } : { range: uidsOf(body.uids).join(','), uid: true };

async function changeFlags(client: Json, folder: string, body: Json) {
  await inFolder(client, folder, async () => {
    if (client.mailbox.exists === 0) {
      return;
    }

    const { range, uid } = rangeOf(body);

    for (const [flag, on] of [['\\Seen', body.seen], ['\\Flagged', body.flagged]] as const) {
      if (on === true) {
        await client.messageFlagsAdd(range, [flag], { uid });
      } else if (on === false) {
        await client.messageFlagsRemove(range, [flag], { uid });
      }
    }
  });
}

// --- Sending ---

const addressOf = ({ name, email }: Person) => (name === '' || name === email ? email : { name, address: email });

/** Sends a message, keeps it in the account's folder of sent messages, and marks the one it answers. */
async function send(account: Account, body: Json) {
  const to = peopleOf(body.to);
  const cc = peopleOf(body.cc);
  const bcc = peopleOf(body.bcc);
  const replyTo: MessageRef | undefined = body.replyTo ? refOf(body.replyTo) : undefined;
  const forwardOf: MessageRef | undefined = body.forwardOf ? refOf(body.forwardOf) : undefined;

  if (to.length + cc.length + bcc.length === 0) {
    throw new GatewayError('The message has no recipient.');
  }

  const attachments: Json[] = (Array.isArray(body.attachments) ? body.attachments : []).map((file: Json) => ({
    filename: textOf(file?.name, 'attachment\'s name'),
    content: textOf(file?.content, 'attachment\'s content', false),
    encoding: 'base64',
    contentType: textOf(file?.type, 'type', false) || 'application/octet-stream',
  }));

  const thread: { inReplyTo?: string; references?: string[] } = {};

  // What the message refers to is read from the server: the message it answers, the files of a forwarded one.
  if (replyTo || forwardOf) {
    await withImap(account, (client) =>
      inFolder(client, (replyTo ?? forwardOf)!.folder, async () => {
        const { mail } = await parsedOf(client, (replyTo ?? forwardOf)!.uid);

        if (replyTo && mail.messageId) {
          thread.inReplyTo = mail.messageId;
          thread.references = [...String(mail.references ?? '').split(/\s+/).filter(Boolean), mail.messageId];
        }

        if (forwardOf) {
          for (const { filename, content, mimeType, disposition, related } of mail.attachments ?? []) {
            if (!(disposition === 'inline' && related === true)) {
              attachments.push({
                filename: filename || 'attachment',
                content: base64Of(content),
                encoding: 'base64',
                contentType: mimeType,
              });
            }
          }
        }
      }));
  }

  const from = addressOf({ name: account.person, email: account.email });
  const html = textOf(body.html, 'html', false);

  const raw: Uint8Array = await new MailComposer({
    from,
    to: to.map(addressOf),
    cc: cc.map(addressOf),
    subject: textOf(body.subject, 'subject', false),
    // Both forms of the message, for the reader to choose; without markup only the text.
    text: textOf(body.text, 'text', false),
    ...(html === '' ? {} : { html }),
    attachments,
    ...thread,
  }).compile().build();

  try {
    await smtpOf(account).sendMail({
      envelope: { from: account.email, to: [...to, ...cc, ...bcc].map(({ email }) => email) },
      raw,
    });
  } catch (error) {
    throw serverError(error, 'outgoing');
  }

  // It is sent: what follows must not make it look as if it was not.
  let kept = false;

  try {
    await withImap(account, async (client) => {
      let sent = (await foldersOf(client)).find(({ kind }) => kind === 'sent')?.path;

      // An account without such a folder gets one.
      if (sent === undefined) {
        sent = 'Sent';
        await client.mailboxCreate(sent);
      }

      await client.append(sent, raw, ['\\Seen']);
      kept = true;

      if (replyTo) {
        await inFolder(
          client,
          replyTo.folder,
          () => client.messageFlagsAdd(String(replyTo.uid), ['\\Answered'], { uid: true }),
        );
      }
    });
  } catch (error) {
    console.error(error);
  }

  return { kept };
}

// --- Accounts ---

/** Signs in to both servers; throws what the first one that fails says. */
async function test(account: Account) {
  if (account.incoming.host !== '') {
    await withImap(account, () => Promise.resolve());
  }

  if (account.outgoing.host !== '') {
    try {
      await smtpOf(account).verify();
    } catch (error) {
      throw serverError(error, 'outgoing');
    }
  }

  return {};
}

/** A provider's servers by the address's domain, from Thunderbird's list of providers; `null`: not listed there. */
async function discover(email: string) {
  const [local = '', domain = ''] = email.trim().toLowerCase().split('@');

  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) {
    throw new GatewayError('This is no email address.');
  }

  let xml = '';

  try {
    const answer = await fetch(`https://autoconfig.thunderbird.net/v1.1/${domain}`, {
      signal: AbortSignal.timeout(SERVER_TIMEOUT),
    });

    xml = answer.ok ? await answer.text() : '';
  } catch {
    // Not reached: as if not listed.
  }

  const serverOfKind = (tag: string, kind: string): Server | null => {
    const block = new RegExp(`<${tag}\\s+type="${kind}"[^>]*>([\\s\\S]*?)</${tag}>`, 'i').exec(xml)?.[1];
    const value = (name: string) => new RegExp(`<${name}>([^<]*)</${name}>`, 'i').exec(block ?? '')?.[1]?.trim() ?? '';

    if (!block || value('hostname') === '') {
      return null;
    }

    const socket = value('socketType').toUpperCase();

    return {
      host: value('hostname').replaceAll('%EMAILDOMAIN%', domain),
      port: Number(value('port')) || null,
      security: socket === 'SSL' ? 'tls' : socket === 'STARTTLS' ? 'starttls' : 'none',
      user: value('username')
        .replaceAll('%EMAILADDRESS%', email.trim())
        .replaceAll('%EMAILLOCALPART%', local)
        .replaceAll('%EMAILDOMAIN%', domain),
    };
  };

  const incoming = serverOfKind('incomingServer', 'imap');
  const outgoing = serverOfKind('outgoingServer', 'smtp');

  return { servers: incoming && outgoing ? { incoming, outgoing } : null };
}

/** The account of the request: a saved one of the user's own, or (for `test`) the servers the request has. */
async function accountOf(body: Json, authorization: string): Promise<Account> {
  const id = body.account;
  let row: AccountRow | undefined;
  let secret: SecretRow | undefined;

  if (id !== undefined) {
    if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id)) {
      throw new GatewayError('There is no such account.', 404);
    }

    // With the user's token: the row-level rules give only the user's own accounts.
    [row] = await rowsOf<AccountRow>(`organizer_accounts?id=eq.${id}&select=*`, authorization, ANON_KEY);

    // Only a test may be of an account that is not saved yet.
    if (!row && !(body.op === 'test' && body.incoming)) {
      throw new GatewayError('There is no such account.', 404);
    }

    // Only of an account the user's token gave: the service's key would read anybody's passwords.
    if (row) {
      [secret] = await rowsOf<SecretRow>(
        `organizer_account_secrets?account_id=eq.${id}&select=imap_password,smtp_password`,
        `Bearer ${SERVICE_KEY}`,
        SERVICE_KEY,
      );
    }
  }

  const saved: Account | undefined = row && {
    person: row.person,
    email: row.email,
    incoming: { host: row.imap_host, port: row.imap_port, security: row.imap_security, user: row.imap_user },
    outgoing: { host: row.smtp_host, port: row.smtp_port, security: row.smtp_security, user: row.smtp_user },
    passwords: { incoming: secret?.imap_password ?? '', outgoing: secret?.smtp_password ?? '' },
  };

  // A test is of what the form has, saved or not; a password it leaves out is the saved one.
  if (body.op === 'test' && body.incoming) {
    return {
      person: saved?.person ?? '',
      email: saved?.email ?? '',
      incoming: serverOf(body.incoming, 'incoming mail server'),
      outgoing: serverOf(body.outgoing, 'outgoing mail server'),
      passwords: {
        incoming: body.passwords?.incoming ?? saved?.passwords.incoming ?? '',
        outgoing: body.passwords?.outgoing ?? saved?.passwords.outgoing ?? '',
      },
    };
  }

  if (!saved) {
    throw new GatewayError('There is no such account.', 404);
  }

  return saved;
}

// --- The request ---

async function answerTo(request: Request): Promise<Response> {
  const authorization = request.headers.get('Authorization') ?? '';
  const body: Json = await request.json().catch(() => ({}));
  const op: string = body?.op ?? '';

  if (op === 'discover') {
    // Only for a signed-in user: the database is asked for nothing else here.
    await rowsOf('organizer_accounts?select=id&limit=1', authorization, ANON_KEY);

    return json(await discover(textOf(body.email, 'email address')));
  }

  const account = await accountOf(body, authorization);
  const folder = () => textOf(body.folder, 'folder');

  switch (op) {
    case 'test':
      return json(await test(account));
    case 'send':
      return json(await send(account, body));
    case 'folders':
      return json(await withImap(account, foldersOf));
    case 'messages':
      return json(await withImap(account, (client) => messagesOf(client, folder(), body)));
    case 'message':
      return json(await withImap(account, (client) => messageOf(client, refOf(body))));
    case 'attachment':
      return await withImap(account, (client) => attachmentOf(client, refOf(body), body.index));
    case 'flags':
      await withImap(account, (client) => changeFlags(client, folder(), body));
      break;
    case 'move':
      await withImap(
        account,
        (client) =>
          inFolder(
            client,
            folder(),
            () => client.messageMove(uidsOf(body.uids).join(','), textOf(body.to, 'folder to move to'), { uid: true }),
          ),
      );
      break;
    case 'delete':
      await withImap(account, (client) =>
        inFolder(client, folder(), async () => {
          const { range, uid } = rangeOf(body);

          if (client.mailbox.exists > 0) {
            await client.messageDelete(range, { uid });
          }
        }));
      break;
    case 'createFolder':
      await withImap(account, (client) => client.mailboxCreate(textOf(body.path, 'folder\'s name')));
      break;
    case 'renameFolder':
      await withImap(account, (client) => client.mailboxRename(folder(), textOf(body.to, 'folder\'s new name')));
      break;
    case 'deleteFolder':
      await withImap(account, (client) => client.mailboxDelete(folder()));
      break;
    default:
      throw new GatewayError('There is no such operation.');
  }

  return json({});
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    return await answerTo(request);
  } catch (error) {
    if (error instanceof GatewayError) {
      return json({ message: error.message }, error.status);
    }

    console.error(error);

    return json({ message: 'The gateway failed.' }, 500);
  }
});
