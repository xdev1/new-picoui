export type { ReadEntry };
export { readTar };

// A file read back from a TAR: what the tests compare.
type ReadEntry = {
  name: string;
  mode: number;
  seconds: number;
  text: string;
  bytes: Uint8Array;
};

// Reads a TAR the way a tar tool does: header by header (checking the magic and the checksum), a pax header's path for
// the next file, up to the two empty blocks at the end. A gzipped one is unpacked first.
async function readTar(tar: Blob): Promise<ReadEntry[]> {
  let buffer = await tar.arrayBuffer();

  if (tar.type === 'application/gzip') {
    const stream = new Response(buffer).body?.pipeThrough(new DecompressionStream('gzip'));

    buffer = await new Response(stream).arrayBuffer();
  }

  const bytes = new Uint8Array(buffer);
  const entries: ReadEntry[] = [];
  let paxPath: string | undefined;
  let at = 0;

  expectValue(bytes.length % 512, 0, 'blocks');

  while (bytes.subarray(at, at + 512).some((byte) => byte !== 0)) {
    const header = bytes.subarray(at, at + 512);
    const field = (from: number, length: number) =>
      new TextDecoder().decode(header.subarray(from, from + length)).replace(/\0.*$/s, '');
    const size = Number.parseInt(field(124, 12), 8);
    const checksum = header.reduce((sum, byte, index) => sum + (index >= 148 && index < 156 ? 32 : byte), 0);

    expectValue(field(257, 6) === 'ustar' ? 1 : 0, 1, 'magic');
    expectValue(Number.parseInt(field(148, 8), 8), checksum, 'checksum');

    const content = bytes.slice(at + 512, at + 512 + size);

    at += 512 + Math.ceil(size / 512) * 512;

    if (field(156, 1) === 'x') {
      const record = new TextDecoder().decode(content);
      const match = /^(\d+) path=(.*)\n$/s.exec(record);

      expectValue(Number(match?.[1]), content.length, 'pax length');
      paxPath = match?.[2];
      continue;
    }

    entries.push({
      name: paxPath ?? field(0, 100),
      mode: Number.parseInt(field(100, 8), 8),
      seconds: Number.parseInt(field(136, 12), 8),
      text: new TextDecoder().decode(content),
      bytes: content,
    });
    paxPath = undefined;
  }

  expectValue(bytes.length - at >= 1024 ? 1 : 0, 1, 'end blocks');

  return entries;
}

function expectValue(actual: number, expected: number, what: string): void {
  if (actual !== expected) {
    throw new Error(`${what}: ${actual} instead of ${expected}`);
  }
}
