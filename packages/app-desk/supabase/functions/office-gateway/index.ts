// The gateway of the app "Office" between Files' storage and a tenant's document server (Euro-Office): the
// browser asks it for a document's editor, and the document server asks it for the file and gives it back.
//
// `/functions/v1/office-gateway?op=<operation>`:
// - `open` (`POST`, `&tenant=<id>&file=<id>[&language=<language>&locale=<locale>&dark=true]`, with the user's
//   token): the document server's address, the file's name and the editor's configuration, signed with the
//   tenant's secret for the document server.
// - `file` (`GET`, `&token=<token>`): the file's content, for the document server.
// - `callback` (`POST`, `&token=<token>`): the document server's word of a document's state; an edited one is
//   fetched from it and put in the file's place.
//
// The document server has no token of Supabase's, so the function is served without that check (`verify_jwt`):
// `open` asks the database with the user's token (the row-level rules), the other two take the token `open`
// made, which names the file and is signed with the service's key.
//
// Its environment:
// - `OFFICE_GATEWAY_URL`: the function's address as the document servers reach it; left out, the instance's own.
// - `OFFICE_INTERNAL_SERVERS`: a JSON object of document servers' addresses as the browsers have them, each with
//   the one the gateway reaches it at (`{"http://localhost:8080":"http://office-docs"}`), where the two differ.
//
// It has no dependency: the database and the storage are asked by their REST APIs.

type FileRow = { id: string; name: string };
type Settings = { server: string; chat: boolean };
type Session = { tenant: string; file: string; exp: number };

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const GATEWAY_URL = Deno.env.get('OFFICE_GATEWAY_URL') || `${SUPABASE_URL}/functions/v1/office-gateway`;
const internalServers: Record<string, string> = JSON.parse(Deno.env.get('OFFICE_INTERNAL_SERVERS') || '{}');

/** How long a document may stay open: its last save comes after its last editor left. */
const SESSION_SECONDS = 24 * 60 * 60;

/** The editor of each kind of file, by the end of its name. */
const documentTypes: Record<string, string> = {
  doc: 'word',
  docx: 'word',
  odt: 'word',
  rtf: 'word',
  txt: 'word',
  xls: 'cell',
  xlsx: 'cell',
  ods: 'cell',
  csv: 'cell',
  ppt: 'slide',
  pptx: 'slide',
  odp: 'slide',
};

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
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

const serviceHeaders = { Authorization: `Bearer ${SERVICE_KEY}`, apikey: SERVICE_KEY };

/**
 * Rows of a table by the database's REST API, with the given token: the user's (the row-level rules) or the
 * service's.
 */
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

// --- Tokens (JSON Web Tokens, HS256) ---

const encoder = new TextEncoder();

function base64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function bytesOf(base64: string): Uint8Array {
  return Uint8Array.from(atob(base64.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0));
}

function keyOf(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ]);
}

async function signed(payload: unknown, secret: string): Promise<string> {
  const text = (value: unknown) => base64Url(encoder.encode(JSON.stringify(value)));
  const content = `${text({ alg: 'HS256', typ: 'JWT' })}.${text(payload)}`;
  const signature = await crypto.subtle.sign('HMAC', await keyOf(secret), encoder.encode(content));

  return `${content}.${base64Url(new Uint8Array(signature))}`;
}

/** The session a token of `open` names; refused when it is not ours or too old. */
async function sessionOf(token: string | null): Promise<Session> {
  const [header = '', payload = '', signature = ''] = (token ?? '').split('.');
  let valid = false;

  try {
    valid = await crypto.subtle.verify(
      'HMAC',
      await keyOf(SERVICE_KEY),
      bytesOf(signature),
      encoder.encode(`${header}.${payload}`),
    );
  } catch {
    // No token at all.
  }

  const session: Session | undefined = valid ? JSON.parse(new TextDecoder().decode(bytesOf(payload))) : undefined;

  if (!session || session.exp < Date.now() / 1000) {
    throw new GatewayError('This document is no longer open.', 403);
  }

  return session;
}

// --- The file's content, in the shell's bucket of the apps' files ---

function objectUrl(session: Pick<Session, 'tenant' | 'file'>): string {
  return `${SUPABASE_URL}/storage/v1/object/apps/${session.tenant}/files/${session.file}`;
}

// --- The operations ---

async function open(request: Request, params: URLSearchParams): Promise<Response> {
  const tenant = params.get('tenant') ?? '';
  const fileId = params.get('file') ?? '';
  const authorization = request.headers.get('Authorization') ?? '';

  if (!/^[0-9a-f-]{36}$/.test(tenant) || !/^[0-9a-f-]{36}$/.test(fileId)) {
    throw new GatewayError('There is no such document.', 404);
  }

  // With the user's token: the row-level rules say whether the user has the file, and may use Office.
  const [file] = await rowsOf<FileRow>(
    `files_files?id=eq.${fileId}&tenant_id=eq.${tenant}&deleted_at=is.null&select=id,name`,
    authorization,
    ANON_KEY,
  );

  if (!file) {
    throw new GatewayError('There is no such document.', 404);
  }

  const [settings] = await rowsOf<Settings>(
    `office_settings?tenant_id=eq.${tenant}&select=server,chat`,
    authorization,
    ANON_KEY,
  );

  const [secret] = await rowsOf<{ secret: string }>(
    `office_secrets?tenant_id=eq.${tenant}&select=secret`,
    serviceHeaders.Authorization,
    SERVICE_KEY,
  );

  if (!settings || !secret?.secret) {
    throw new GatewayError(
      'This workspace has no document server yet: an administrator sets it in Office\'s settings.',
    );
  }

  const fileType = file.name.split('.').pop()?.toLowerCase() ?? '';
  const documentType = documentTypes[fileType];

  if (!documentType) {
    throw new GatewayError('Office does not open this kind of file.');
  }

  const userAnswer = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { Authorization: authorization, apikey: ANON_KEY },
  });

  if (!userAnswer.ok) {
    throw new GatewayError('You are not signed in.', 401);
  }

  const user: { id: string; email?: string } = await userAnswer.json();
  const [profile] = await rowsOf<{ name: string }>(
    `profiles?user_id=eq.${user.id}&select=name`,
    authorization,
    ANON_KEY,
  );

  // The content's state names the editing session: who opens the same state edits together, a saved one is new.
  const content = await fetch(objectUrl({ tenant, file: fileId }), { method: 'HEAD', headers: serviceHeaders });

  if (!content.ok) {
    throw new GatewayError('The document has no content.', 404);
  }

  const state = Date.parse(content.headers.get('last-modified') ?? '') || 0;
  const session: Session = { tenant, file: fileId, exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS };
  const token = encodeURIComponent(await signed(session, SERVICE_KEY));

  // The user's settings, as the app gives them: the editor's language, its formats and its light or dark theme.
  const tagOf = (
    name: string,
  ) => (/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(params.get(name) ?? '') ? params.get(name) : null);
  const language = tagOf('language');
  const region = tagOf('locale');

  const config = {
    documentType,
    document: {
      fileType,
      key: `${fileId}_${state}`,
      title: file.name,
      url: `${GATEWAY_URL}?op=file&token=${token}`,
      permissions: { edit: true, download: true, print: true, chat: settings.chat },
    },
    editorConfig: {
      mode: 'edit',
      callbackUrl: `${GATEWAY_URL}?op=callback&token=${token}`,
      user: { id: user.id, name: profile?.name || user.email || '' },
      ...(language ? { lang: language } : {}),
      ...(region ? { region } : {}),
      customization: { forcesave: true, uiTheme: params.get('dark') === 'true' ? 'default-dark' : 'default-light' },
    },
  };

  return json({
    server: settings.server,
    title: file.name,
    config: { ...config, token: await signed(config, secret.secret) },
  });
}

async function fileOf(params: URLSearchParams): Promise<Response> {
  const session = await sessionOf(params.get('token'));
  const content = await fetch(objectUrl(session), { headers: serviceHeaders });

  if (!content.ok) {
    throw new GatewayError('The document has no content.', 404);
  }

  return new Response(content.body, {
    headers: { 'Content-Type': content.headers.get('Content-Type') ?? 'application/octet-stream' },
  });
}

/** The document server's states that come with an edited document: all editors left, or one saved meanwhile. */
const SAVED_STATES: readonly number[] = [2, 6];

async function callback(request: Request, params: URLSearchParams): Promise<Response> {
  const session = await sessionOf(params.get('token'));
  const body: { status?: number; url?: string } = await request.json();

  if (!SAVED_STATES.includes(body.status ?? 0) || !body.url) {
    return json({ error: 0 });
  }

  const [settings] = await rowsOf<Settings>(
    `office_settings?tenant_id=eq.${session.tenant}&select=server`,
    serviceHeaders.Authorization,
    SERVICE_KEY,
  );

  if (!settings) {
    throw new GatewayError('The workspace has no document server.');
  }

  // Fetched from the tenant's document server only, whatever host the given address names (the server writes
  // the one its browsers use, which the gateway may not reach).
  const given = new URL(body.url);
  const server = (internalServers[settings.server] ?? settings.server).replace(/\/+$/, '');
  const edited = await fetch(`${server}${given.pathname}${given.search}`);

  if (!edited.ok) {
    throw new Error(`The document server answers ${edited.status} for the edited document.`);
  }

  const content = await edited.arrayBuffer();
  const [file] = await rowsOf<{ type: string }>(
    `files_files?id=eq.${session.file}&tenant_id=eq.${session.tenant}&select=type`,
    serviceHeaders.Authorization,
    SERVICE_KEY,
  );

  // A file deleted for good meanwhile is not made again.
  if (!file) {
    return json({ error: 0 });
  }

  const stored = await fetch(objectUrl(session), {
    method: 'PUT',
    headers: { ...serviceHeaders, 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'true' },
    body: content,
  });

  if (!stored.ok) {
    throw new Error(`The storage answers ${stored.status}: ${await stored.text()}`);
  }

  const changed = await fetch(`${SUPABASE_URL}/rest/v1/files_files?id=eq.${session.file}`, {
    method: 'PATCH',
    headers: { ...serviceHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({ size: content.byteLength }),
  });

  if (!changed.ok) {
    throw new Error(`The database answers ${changed.status}: ${await changed.text()}`);
  }

  return json({ error: 0 });
}

// --- The request ---

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const params = new URL(request.url).searchParams;
  const op = params.get('op');

  try {
    if (op === 'open') {
      return await open(request, params);
    }

    if (op === 'file') {
      return await fileOf(params);
    }

    if (op === 'callback') {
      return await callback(request, params);
    }

    throw new GatewayError('The gateway does not know this operation.');
  } catch (error) {
    if (!(error instanceof GatewayError)) {
      console.error(error);
    }

    // The document server reads `error`: anything but 0 makes it try again, and tell its users.
    if (op === 'callback') {
      return json({ error: 1 }, 200);
    }

    return error instanceof GatewayError
      ? json({ message: error.message }, error.status)
      : json({ message: 'The gateway failed.' }, 500);
  }
});
