import type { IncomingMessage, ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream } from 'node:stream/web';

export { answerWith };

const MAX_BODY_BYTES = 1024 * 1024;

/** Answers a request of Node's server by a function on the web's `Request` and `Response`. */
async function answerWith(
  fetch: (request: Request) => Promise<Response>,
  incoming: IncomingMessage,
  outgoing: ServerResponse,
): Promise<void> {
  let response: Response;

  try {
    const request = await requestOf(incoming);

    response = request === undefined ? new Response(null, { status: 413 }) : await fetch(request);
  } catch {
    // No request that can be read (its URL, its method).
    response = new Response(null, { status: 400 });
  }

  outgoing.statusCode = response.status;
  outgoing.setHeaders(response.headers);

  if (response.body === null) {
    outgoing.end();
    return;
  }

  // As it comes: a file may be larger than the memory. A browser that goes away, or a file that cannot be read, ends it;
  // the status is out already.
  await pipeline(Readable.fromWeb(response.body as ReadableStream), outgoing).catch(() => {});
}

// `undefined`: its body is too large.
async function requestOf(incoming: IncomingMessage): Promise<Request | undefined> {
  const { method = 'GET', headers, url = '/' } = incoming;
  const chunks: Buffer[] = [];
  let length = 0;

  // Always to its end, though not kept once it is too large: a request that is not read gets no answer.
  for await (const chunk of incoming as AsyncIterable<Buffer>) {
    length += chunk.length;

    if (length > MAX_BODY_BYTES) {
      chunks.length = 0;
    } else {
      chunks.push(chunk);
    }
  }

  if (length > MAX_BODY_BYTES) {
    return undefined;
  }

  return new Request(new URL(url, `http://${headers.host ?? 'localhost'}`), {
    method,
    headers: Object.entries(headers).flatMap(([name, value]) =>
      value === undefined ? [] : [[name, Array.isArray(value) ? value.join(', ') : value] as [string, string]]
    ),
    ...(length > 0 ? { body: Buffer.concat(chunks) } : {}),
  });
}
