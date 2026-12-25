// The gateway of the app "Files" to its mount points: the browser asks it, and it speaks to the mount's storage
// with the mount's credentials, which never leave the server.
//
// One request per operation, the same for every kind of storage:
// `POST /functions/v1/files-gateway?mount=<id>&op=<operation>&path=<path>[&to=<path>]`, with the user's token.
// - `list`: the folder's entries, as JSON. `download`: the file's content. `upload`: the request's body as the file.
// - `mkdir`: a new folder. `move`: to the path `to` (so also a new name). `delete`: a file, or a folder with all in it.
//
// It has no dependency: the database is asked by its REST API.

type Mount = { id: string; kind: string; url: string; username: string };
type Secret = { password: string };
type Entry = { name: string; kind: 'folder' | 'file'; size: number; type: string; modified: string };

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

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

/** Rows of a table by the database's REST API, with the given token: the user's (the row-level rules) or the service's. */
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

/** A path inside a mount: it starts with `/`, and no segment leads out of it. */
function checkedPath(path: string | null): string {
  const segments = (path ?? '').split('/').slice(1);

  if (!path?.startsWith('/') || (path !== '/' && segments.some((segment) => ['', '.', '..'].includes(segment)))) {
    throw new GatewayError('This is no path of the mount point.');
  }

  return path;
}

// --- WebDAV ---

function davUrl(mount: Mount, path: string, folder = false): string {
  const encoded = path.split('/').map(encodeURIComponent).join('/');

  return mount.url.replace(/\/+$/, '') + (folder && !encoded.endsWith('/') ? `${encoded}/` : encoded);
}

async function dav(method: string, url: string, user: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);

  if (user) {
    headers.set('Authorization', `Basic ${btoa(user)}`);
  }

  let answer: Response;

  try {
    answer = await fetch(url, { ...init, method, headers, redirect: 'manual' });
  } catch {
    throw new GatewayError('The storage does not answer.', 502);
  }

  if (answer.status === 401 || answer.status === 403) {
    throw new GatewayError('The storage refuses the mount point\'s user or password.', 502);
  }

  if (answer.status === 404) {
    throw new GatewayError('The storage has no such file or folder.', 404);
  }

  if (answer.status === 412 || answer.status === 405) {
    throw new GatewayError('There is one of this name already.', 409);
  }

  if (answer.status >= 300) {
    throw new GatewayError(`The storage answers with an error (${answer.status}).`, 502);
  }

  return answer;
}

/** The text of the first element of that local name in a piece of a WebDAV answer, whatever its namespace prefix. */
function textOf(xml: string, name: string): string {
  const match = new RegExp(`<(?:[\\w-]+:)?${name}\\b[^>]*>([\\s\\S]*?)</(?:[\\w-]+:)?${name}>`, 'i').exec(xml);

  return (match?.[1] ?? '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
}

async function davList(mount: Mount, user: string, path: string): Promise<Entry[]> {
  const url = davUrl(mount, path, true);

  const answer = await dav('PROPFIND', url, user, {
    headers: { Depth: '1', 'Content-Type': 'application/xml' },
    body: '<?xml version="1.0"?><propfind xmlns="DAV:"><prop><resourcetype/><getcontentlength/>'
      + '<getlastmodified/><getcontenttype/></prop></propfind>',
  });

  const own = decodeURIComponent(new URL(url).pathname).replace(/\/+$/, '');
  const responses = (await answer.text()).split(/<(?:[\w-]+:)?response\b[^>]*>/i).slice(1);
  const entries: Entry[] = [];

  for (const response of responses) {
    const href = textOf(response, 'href');
    const pathname = decodeURIComponent(new URL(href, url).pathname).replace(/\/+$/, '');
    const modified = new Date(textOf(response, 'getlastmodified'));

    // The folder itself is among its entries.
    if (pathname !== own) {
      const folder = /<(?:[\w-]+:)?collection\b/i.test(response);

      entries.push({
        name: pathname.slice(pathname.lastIndexOf('/') + 1),
        kind: folder ? 'folder' : 'file',
        size: folder ? 0 : Number(textOf(response, 'getcontentlength')) || 0,
        type: folder ? '' : textOf(response, 'getcontenttype'),
        modified: Number.isNaN(modified.getTime()) ? '' : modified.toISOString(),
      });
    }
  }

  return entries.sort((first, second) =>
    first.kind === second.kind ? first.name.localeCompare(second.name) : first.kind === 'folder' ? -1 : 1
  );
}

async function webdav(
  mount: Mount,
  user: string,
  op: string,
  path: string,
  request: Request,
  to: string,
) {
  if (!/^https?:\/\//i.test(mount.url)) {
    throw new GatewayError('The mount point\'s address is no web address.');
  }

  if (op === 'list') {
    return json(await davList(mount, user, path));
  }

  if (path === '/') {
    throw new GatewayError('This is the mount point itself.');
  }

  if (op === 'download') {
    const answer = await dav('GET', davUrl(mount, path), user);

    return new Response(answer.body, { headers: { ...corsHeaders, 'Content-Type': 'application/octet-stream' } });
  }

  if (op === 'upload') {
    // Not over a file that is there: asked first, as `If-None-Match` is not every server's.
    const name = path.slice(path.lastIndexOf('/') + 1);
    const siblings = await davList(mount, user, path.slice(0, path.lastIndexOf('/')) || '/');

    if (siblings.some((entry) => entry.name === name)) {
      throw new GatewayError('There is one of this name already.', 409);
    }

    await dav('PUT', davUrl(mount, path), user, { body: await request.arrayBuffer() });
  } else if (op === 'mkdir') {
    await dav('MKCOL', davUrl(mount, path, true), user);
  } else if (op === 'move') {
    await dav('MOVE', davUrl(mount, path), user, {
      headers: { Destination: davUrl(mount, checkedPath(to)), Overwrite: 'F' },
    });
  } else if (op === 'delete') {
    await dav('DELETE', davUrl(mount, path), user);
  } else {
    throw new GatewayError('There is no such operation.');
  }

  return json({});
}

// --- The request ---

async function answerTo(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const mountId = params.get('mount') ?? '';
  const authorization = request.headers.get('Authorization') ?? '';

  if (!/^[0-9a-f-]{36}$/.test(mountId)) {
    throw new GatewayError('There is no such mount point.', 404);
  }

  // With the user's token: the row-level rules say whether the user may use the mount.
  const [mount] = await rowsOf<Mount>(
    `files_mounts?id=eq.${mountId}&select=id,kind,url,username`,
    authorization,
    ANON_KEY,
  );

  if (!mount) {
    throw new GatewayError('There is no such mount point.', 404);
  }

  const [secret] = await rowsOf<Secret>(
    `files_mount_secrets?mount_id=eq.${mountId}&select=password`,
    `Bearer ${SERVICE_KEY}`,
    SERVICE_KEY,
  );

  const path = checkedPath(params.get('path'));

  if (mount.kind === 'webdav') {
    // What WebDAV's basic sign-in takes; `''`: none.
    const user = mount.username ? `${mount.username}:${secret?.password ?? ''}` : '';

    return await webdav(mount, user, params.get('op') ?? '', path, request, params.get('to') ?? '');
  }

  throw new GatewayError('The gateway does not know this kind of mount point.');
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
