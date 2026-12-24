import { readFile } from 'node:fs/promises';
import { extname, join, sep } from 'node:path';

export { fileResponse };

const types: Readonly<Record<string, string>> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

const FALLBACK = '/index.html';

/** A file of the built shell. Every path that is none is the shell's page, except in the folders of files. */
async function fileResponse(root: string, request: Request): Promise<Response> {
  const { pathname } = new URL(request.url);

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405 });
  }

  const response = await responseOf(root, pathname);

  if (response !== undefined) {
    return response;
  }

  return /^\/(?:apps|assets)\//.test(pathname)
    ? new Response(null, { status: 404 })
    : await responseOf(root, FALLBACK) ?? new Response(null, { status: 404 });
}

async function responseOf(root: string, pathname: string): Promise<Response | undefined> {
  let path: string;

  try {
    path = join(root, decodeURIComponent(pathname));
  } catch {
    return undefined;
  }

  const type = types[extname(path)];

  // Nothing outside the folder (`%2e%2e%2f`), nothing of an unknown kind.
  if (type === undefined || path.includes('\0') || !path.startsWith(join(root, sep))) {
    return undefined;
  }

  const content = await readFile(path).catch(() => undefined);

  return content === undefined ? undefined : new Response(content, {
    headers: {
      'Content-Type': type,
      // The names in `assets/` have a hash of their content.
      'Cache-Control': pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      'Content-Security-Policy': 'frame-ancestors \'self\'',
      'Referrer-Policy': 'same-origin',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
