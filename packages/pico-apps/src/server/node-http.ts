import type { IncomingMessage, ServerResponse } from 'node:http';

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
  outgoing.end(Buffer.from(await response.arrayBuffer()));
}

// `undefined`: its body is too large.
async function requestOf(incoming: IncomingMessage): Promise<Request | undefined> {
  const { method = 'GET', headers, url = '/' } = incoming;
  const chunks: Buffer[] = [];
  let length = 0;

  for await (const chunk of incoming as AsyncIterable<Buffer>) {
    length += chunk.length;

    if (length > MAX_BODY_BYTES) {
      return undefined;
    }

    chunks.push(chunk);
  }

  return new Request(new URL(url, `http://${headers.host ?? 'localhost'}`), {
    method,
    headers: Object.entries(headers).flatMap(([name, value]) =>
      value === undefined ? [] : [[name, Array.isArray(value) ? value.join(', ') : value] as [string, string]]
    ),
    ...(length > 0 ? { body: Buffer.concat(chunks) } : {}),
  });
}
