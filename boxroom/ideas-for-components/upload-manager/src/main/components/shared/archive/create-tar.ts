import { createGzip } from './create-gzip.js';
import { blobOf } from './data.js';
import type { ArchiveEntry, TarOptions } from './types.js';

export { createTar };

// A TAR is made of blocks of 512 bytes (POSIX ustar, with pax extended headers).
const BLOCK_SIZE = 512;

// The fields of a header: their offsets and lengths.
const NAME_LENGTH = 100;
const MODE_AT = 100;
const SIZE_AT = 124;
const SIZE_LENGTH = 12;
const DATE_AT = 136;
const CHECKSUM_AT = 148;
const TYPE_AT = 156;
const MAGIC_AT = 257;

const TYPE_FILE = '0';
const TYPE_PAX = 'x';
const FILE_MODE = 0o644;

// The size field holds 11 octal digits: up to 8 GB.
const MAX_SIZE = 8 ** 11 - 1;

/**
 * A TAR file of the given files, as a `Blob`: `application/x-tar`, or with `gzip` compressed by the browser
 * (`CompressionStream('gzip')`, `application/gzip`). Everything stays in memory. The entries may be an async
 * iterable, so each file is loaded only when it is packed. A name longer than 100 bytes or not ASCII gets a pax header
 * (in UTF-8). Throws a `RangeError` for an empty name and a file of 8 GB or more.
 */
async function createTar(
  entries: Iterable<ArchiveEntry> | AsyncIterable<ArchiveEntry>,
  options: TarOptions = {},
): Promise<Blob> {
  const parts: BlobPart[] = [];

  for await (const entry of entries) {
    if (entry.name === '') {
      throw new RangeError('A TAR entry needs a name.');
    }

    const data = await blobOf(entry.data);
    const seconds = Math.floor((entry.date ?? new Date()).getTime() / 1000);

    if (data.size > MAX_SIZE) {
      throw new RangeError('A file in a TAR has at most 8 GB.');
    }

    // A name only in ASCII and short enough fits the header itself; else a pax header before it holds the real one.
    if (!/^[\x20-\x7e]*$/.test(entry.name) || entry.name.length > NAME_LENGTH) {
      const pax = new TextEncoder().encode(paxRecord('path', entry.name));

      parts.push(header('PaxHeader', pax.length, seconds, TYPE_PAX), pax, padding(pax.length));
    }

    parts.push(header(asciiName(entry.name), data.size, seconds, TYPE_FILE), data, padding(data.size));
  }

  parts.push(new Uint8Array(2 * BLOCK_SIZE));

  const tar = new Blob(parts, { type: 'application/x-tar' });

  return options.gzip === true ? createGzip(tar) : tar;
}

function header(name: string, size: number, seconds: number, type: string): Uint8Array<ArrayBuffer> {
  const block = new Uint8Array(BLOCK_SIZE);

  write(block, 0, name.slice(0, NAME_LENGTH));
  write(block, MODE_AT, octal(FILE_MODE, 8));
  write(block, 108, octal(0, 8));
  write(block, 116, octal(0, 8));
  write(block, SIZE_AT, octal(size, SIZE_LENGTH));
  write(block, DATE_AT, octal(seconds, 12));
  write(block, TYPE_AT, type);
  write(block, MAGIC_AT, 'ustar\u000000');
  // The checksum: the sum of the header's bytes, its own field counted as spaces.
  write(block, CHECKSUM_AT, ' '.repeat(8));
  write(block, CHECKSUM_AT, `${block.reduce((sum, byte) => sum + byte, 0).toString(8).padStart(6, '0')}\u0000 `);

  return block;
}

// The name in the header when a pax header holds the real one: its ASCII characters.
function asciiName(name: string): string {
  return name.replace(/[^\x20-\x7e]/g, '_');
}

// `<length> <key>=<value>\n`, the length counting itself (in bytes, the value in UTF-8).
function paxRecord(key: string, value: string): string {
  const rest = ` ${key}=${value}\n`;
  const restLength = new TextEncoder().encode(rest).length;
  let length = restLength;

  // Its digits may make it one digit longer (99 bytes and 2 digits are 101): until it stays the same.
  while (restLength + String(length).length !== length) {
    length = restLength + String(length).length;
  }

  return `${length}${rest}`;
}

function octal(value: number, length: number): string {
  return `${value.toString(8).padStart(length - 1, '0')}\u0000`;
}

function write(block: Uint8Array, at: number, text: string): void {
  for (let index = 0; index < text.length; index++) {
    block[at + index] = text.charCodeAt(index);
  }
}

// The zeros that fill the last block of a content.
function padding(size: number): Uint8Array<ArrayBuffer> {
  return new Uint8Array((BLOCK_SIZE - (size % BLOCK_SIZE)) % BLOCK_SIZE);
}
