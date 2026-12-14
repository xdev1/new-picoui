import type { ArchiveData } from './types.js';

export { blobOf, bytesOf, compressed };

// The bytes of a file's content. A copy of bytes given: the caller's may be a view of a larger buffer, or change later.
// A `Blob` is read by `arrayBuffer()`, so one of another realm (an iframe, a worker; `fetch` in jsdom) works too.
async function bytesOf(data: ArchiveData): Promise<Uint8Array<ArrayBuffer>> {
  if (typeof data === 'string') {
    return new TextEncoder().encode(data);
  }

  if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
    return new Uint8Array(data);
  }

  return new Uint8Array(await data.arrayBuffer());
}

// A file's content as a `Blob` of this realm, a given one as it is (not read). One of another realm is read: a `Blob`
// or a `Response` of this realm would take it for a text ("[object Blob]").
async function blobOf(data: ArchiveData): Promise<Blob> {
  if (data instanceof Blob) {
    return data;
  }

  return new Blob([await bytesOf(data)]);
}

// Compressed by the browser. From the bytes: a `Response` makes the stream (not every `Blob` has `stream()`, jsdom's),
// and it takes only bytes for sure (a `Blob` of another realm would be a text).
async function compressed(data: Uint8Array<ArrayBuffer>, format: CompressionFormat): Promise<Uint8Array<ArrayBuffer>> {
  const stream = new Response(data).body?.pipeThrough(new CompressionStream(format));

  return new Uint8Array(await new Response(stream).arrayBuffer());
}
