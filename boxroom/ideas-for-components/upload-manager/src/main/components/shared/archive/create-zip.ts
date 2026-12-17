import { crc32 } from './crc32.js';
import { bytesOf, compressed } from './data.js';
import { dosDateTime } from './dos-date-time.js';
import type { ArchiveEntry, ZipCompression, ZipOptions } from './types.js';

export { createZip };

// The signatures and sizes of the ZIP's records (APPNOTE.TXT, 4.3).
const LOCAL_HEADER = 0x04034b50;
const CENTRAL_HEADER = 0x02014b50;
const END_OF_CENTRAL_DIRECTORY = 0x06054b50;
const LOCAL_HEADER_SIZE = 30;
const CENTRAL_HEADER_SIZE = 46;
const END_SIZE = 22;

// 2.0: what deflate needs. The flag of bit 11: the name is UTF-8.
const VERSION = 20;
const UTF8_FLAG = 0x0800;
const METHOD_STORE = 0;
const METHOD_DEFLATE = 8;

// Without ZIP64: sizes and offsets in 32 bits, the number of files in 16.
const MAX_SIZE = 0xffffffff;
const MAX_ENTRIES = 0xffff;

// A file as it goes into the ZIP.
type PackedEntry = {
  name: Uint8Array<ArrayBuffer>;
  method: number;
  crc: number;
  size: number;
  data: Uint8Array<ArrayBuffer>;
  date: number;
  time: number;
  offset: number;
};

/**
 * A ZIP file of the given files, as a `Blob` (`application/zip`). The browser compresses
 * (`CompressionStream('deflate-raw')`); everything stays in memory. The entries may be an async iterable, so each file
 * is loaded only when it is packed. Throws a `RangeError` for an empty name, and past what a ZIP without ZIP64 holds
 * (65,535 files, 4 GB).
 */
async function createZip(
  entries: Iterable<ArchiveEntry> | AsyncIterable<ArchiveEntry>,
  options: ZipOptions = {},
): Promise<Blob> {
  const compression = options.compression ?? 'auto';
  const encoder = new TextEncoder();
  const packed: PackedEntry[] = [];
  let offset = 0;

  for await (const entry of entries) {
    if (entry.name === '') {
      throw new RangeError('A ZIP entry needs a name.');
    }

    if (packed.length === MAX_ENTRIES) {
      throw new RangeError(`A ZIP holds at most ${MAX_ENTRIES} files.`);
    }

    const name = encoder.encode(entry.name);
    const bytes = await bytesOf(entry.data);
    const { method, data } = await pack(bytes, compression);
    const { date, time } = dosDateTime(entry.date ?? new Date());

    packed.push({ name, method, crc: crc32(bytes), size: bytes.length, data, date, time, offset });
    offset += LOCAL_HEADER_SIZE + name.length + data.length;
    checkSize(offset);
  }

  const parts: Uint8Array<ArrayBuffer>[] = [];

  for (const entry of packed) {
    parts.push(localHeader(entry), entry.name, entry.data);
  }

  const centralStart = offset;

  for (const entry of packed) {
    const header = centralHeader(entry);

    parts.push(header, entry.name);
    offset += header.length + entry.name.length;
  }

  checkSize(offset);
  parts.push(endOfCentralDirectory(packed.length, offset - centralStart, centralStart));

  return new Blob(parts, { type: 'application/zip' });
}

function checkSize(size: number): void {
  if (size > MAX_SIZE) {
    throw new RangeError('A ZIP without ZIP64 holds at most 4 GB.');
  }
}

async function pack(
  bytes: Uint8Array<ArrayBuffer>,
  compression: ZipCompression,
): Promise<{ method: number; data: Uint8Array<ArrayBuffer> }> {
  if (compression === 'store') {
    return { method: METHOD_STORE, data: bytes };
  }

  const deflated = await compressed(bytes, 'deflate-raw');

  return compression === 'deflate' || deflated.length < bytes.length
    ? { method: METHOD_DEFLATE, data: deflated }
    : { method: METHOD_STORE, data: bytes };
}

function localHeader(entry: PackedEntry): Uint8Array<ArrayBuffer> {
  const header = new DataView(new ArrayBuffer(LOCAL_HEADER_SIZE));

  header.setUint32(0, LOCAL_HEADER, true);
  header.setUint16(4, VERSION, true);
  header.setUint16(6, UTF8_FLAG, true);
  header.setUint16(8, entry.method, true);
  header.setUint16(10, entry.time, true);
  header.setUint16(12, entry.date, true);
  header.setUint32(14, entry.crc, true);
  header.setUint32(18, entry.data.length, true);
  header.setUint32(22, entry.size, true);
  header.setUint16(26, entry.name.length, true);

  return new Uint8Array(header.buffer);
}

function centralHeader(entry: PackedEntry): Uint8Array<ArrayBuffer> {
  const header = new DataView(new ArrayBuffer(CENTRAL_HEADER_SIZE));

  header.setUint32(0, CENTRAL_HEADER, true);
  header.setUint16(4, VERSION, true);
  header.setUint16(6, VERSION, true);
  header.setUint16(8, UTF8_FLAG, true);
  header.setUint16(10, entry.method, true);
  header.setUint16(12, entry.time, true);
  header.setUint16(14, entry.date, true);
  header.setUint32(16, entry.crc, true);
  header.setUint32(20, entry.data.length, true);
  header.setUint32(24, entry.size, true);
  header.setUint16(28, entry.name.length, true);
  header.setUint32(42, entry.offset, true);

  return new Uint8Array(header.buffer);
}

function endOfCentralDirectory(count: number, size: number, offset: number): Uint8Array<ArrayBuffer> {
  const end = new DataView(new ArrayBuffer(END_SIZE));

  end.setUint32(0, END_OF_CENTRAL_DIRECTORY, true);
  end.setUint16(8, count, true);
  end.setUint16(10, count, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);

  return new Uint8Array(end.buffer);
}
