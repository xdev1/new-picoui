import { describe, expect, it } from 'vitest';

import { createGzip } from '../../../../main/components/shared/archive/index.js';

async function gunzip(blob: Blob): Promise<string> {
  const stream = new Response(await blob.arrayBuffer()).body?.pipeThrough(new DecompressionStream('gzip'));

  return new Response(stream).text();
}

describe('createGzip', () => {
  it('compresses a text, bytes and a Blob with gzip', async () => {
    const text = await createGzip('Grüße '.repeat(1000));

    expect(text.type).toBe('application/gzip');
    expect(text.size).toBeLessThan(200);
    expect(await gunzip(text)).toBe('Grüße '.repeat(1000));
    expect(await gunzip(await createGzip(new Uint8Array([72, 105])))).toBe('Hi');
    expect(await gunzip(await createGzip(new Blob(['blob'])))).toBe('blob');
  });

  it('reads a Blob of another realm, which a Blob of this one would take for a text', async () => {
    const foreign = { arrayBuffer: async () => new TextEncoder().encode('foreign').buffer } as unknown as Blob;

    expect(await gunzip(await createGzip(foreign))).toBe('foreign');
  });
});
