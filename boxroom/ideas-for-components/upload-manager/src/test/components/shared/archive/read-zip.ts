import { crc32 } from '../../../../main/components/shared/archive/crc32.js';

export type { ReadEntry };
export { readZip };

// A file read back from a ZIP: what the tests compare.
type ReadEntry = {
  name: string;
  method: number;
  flags: number;
  date: number;
  time: number;
  text: string;
  bytes: Uint8Array;
};

// Reads a ZIP the way an unzip tool does: the end record, then the central directory, then each local header and its
// data; checks the signatures, that both headers agree and the CRC of the unpacked bytes.
async function readZip(zip: Blob): Promise<ReadEntry[]> {
  const buffer = await zip.arrayBuffer();
  const view = new DataView(buffer);
  const endAt = buffer.byteLength - 22;

  expectValue(view.getUint32(endAt, true), 0x06054b50, 'end signature');

  const count = view.getUint16(endAt + 10, true);
  const centralSize = view.getUint32(endAt + 12, true);
  const centralAt = view.getUint32(endAt + 16, true);

  expectValue(centralAt + centralSize, endAt, 'central directory end');

  const entries: ReadEntry[] = [];
  let at = centralAt;

  for (let index = 0; index < count; index++) {
    expectValue(view.getUint32(at, true), 0x02014b50, 'central signature');

    const method = view.getUint16(at + 10, true);
    const crc = view.getUint32(at + 16, true);
    const packedSize = view.getUint32(at + 20, true);
    const size = view.getUint32(at + 24, true);
    const nameLength = view.getUint16(at + 28, true);
    const localAt = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(buffer, at + 46, nameLength));

    expectValue(view.getUint32(localAt, true), 0x04034b50, 'local signature');
    expectValue(view.getUint32(localAt + 14, true), crc, 'local CRC');
    expectValue(view.getUint32(localAt + 18, true), packedSize, 'local packed size');

    const dataAt = localAt + 30 + view.getUint16(localAt + 26, true) + view.getUint16(localAt + 28, true);
    const packed = new Uint8Array(buffer, dataAt, packedSize);
    const bytes = method === 8 ? await inflateRaw(packed) : packed.slice();

    expectValue(bytes.length, size, 'size');
    expectValue(crc32(bytes), crc, 'CRC');
    entries.push({
      name,
      method,
      flags: view.getUint16(at + 8, true),
      date: view.getUint16(at + 14, true),
      time: view.getUint16(at + 12, true),
      text: new TextDecoder().decode(bytes),
      bytes,
    });
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }

  return entries;
}

async function inflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes.slice()]).stream().pipeThrough(new DecompressionStream('deflate-raw'));

  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function expectValue(actual: number, expected: number, what: string): void {
  if (actual !== expected) {
    throw new Error(`${what}: ${actual} instead of ${expected}`);
  }
}
