import { contentTypeOf, dispositionOf } from './file-headers.js';
import type { SignedAddresses } from './signed-addresses.js';

export type { Content };
export { serveFile };

/** A file's content, open to be read once. */
type Content = {
  readonly size: number;
  /** The bytes from `start` to `end`, both included. */
  stream(range: Range): ReadableStream<Uint8Array<ArrayBuffer>>;
  /** Closes it unread. */
  close(): Promise<void>;
};

type Range = { readonly start: number; readonly end: number };

/**
 * Answers a browser at the address of a file: its content, or a part of it (a video is played so),
 * with its name for a download. `contentOf` opens a tenant's file; `undefined`: there is none.
 */
async function serveFile(
  request: Request,
  addresses: SignedAddresses,
  contentOf: (tenant: string, id: string) => Promise<Content | undefined>,
): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  }

  const file = await addresses.read(request.url);

  if (file === undefined) {
    return new Response(null, { status: 403 });
  }

  const content = await contentOf(file.tenant, file.id);

  if (content === undefined) {
    return new Response(null, { status: 404 });
  }

  const { size } = content;
  const headers = new Headers({
    'Content-Type': contentTypeOf(file),
    'Content-Disposition': dispositionOf(file),
    // The browser takes the type as it is said, and guesses none that would run.
    'X-Content-Type-Options': 'nosniff',
    'Accept-Ranges': 'bytes',
    // An address leads to one content, and only who was given it has it.
    'Cache-Control': `private, max-age=${file.secondsLeft}`,
  });
  const range = request.method === 'GET' ? rangeOf(request.headers.get('Range'), size) : undefined;

  if (range === 'outside') {
    await content.close();
    headers.set('Content-Range', `bytes */${size}`);

    return new Response(null, { status: 416, headers });
  }

  const { start, end } = range ?? { start: 0, end: size - 1 };

  headers.set('Content-Length', String(end - start + 1));

  if (range !== undefined) {
    headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  }

  if (request.method === 'HEAD' || size === 0) {
    await content.close();

    return new Response(null, { headers });
  }

  return new Response(content.stream({ start, end }), { status: range === undefined ? 200 : 206, headers });
}

// The one part that is asked for; `undefined`: all of it, also for several parts at once.
function rangeOf(header: string | null, size: number): Range | 'outside' | undefined {
  const [, from = '', to = ''] = /^bytes=(\d*)-(\d*)$/.exec(header ?? '') ?? [];

  if (from === '' && to === '') {
    return undefined;
  }

  // "-500": the last 500 bytes.
  const start = from === '' ? Math.max(0, size - Number(to)) : Number(from);
  const end = from === '' || to === '' ? size - 1 : Math.min(Number(to), size - 1);

  // An end before its start is no range at all.
  if (from !== '' && to !== '' && Number(to) < Number(from)) {
    return undefined;
  }

  return start >= size ? 'outside' : { start, end };
}
