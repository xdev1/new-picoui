export type { ArchiveFormat, ArchiveItem };
export { archiveFormats, archiveOf };

/** One archive of several files (`zip`, `tar`, `tar.gz`), or one file compressed (`gz`). */
type ArchiveFormat = keyof typeof archiveFormats;

/** A file or a folder for an archive. */
type ArchiveItem = {
  /** Its path in the archive, with `/` between the folders. */
  path: string;
  /** A file's content; `null`: a folder, which is kept also when it is empty. */
  content: Blob | null;
  /** When it was changed last. */
  modified: Date;
};

/** The formats, each with what it adds to a name and its MIME type. */
const archiveFormats = {
  zip: { extension: '.zip', type: 'application/zip' },
  tar: { extension: '.tar', type: 'application/x-tar' },
  'tar.gz': { extension: '.tar.gz', type: 'application/gzip' },
  gz: { extension: '.gz', type: 'application/gzip' },
} as const;

/** The size of a tar archive's blocks. */
const TAR_BLOCK = 512;

/** What a zip archive without the Zip64 extension holds at most: entries, and bytes per number. */
const ZIP_MAX_ENTRIES = 0xffff;
const ZIP_MAX_SIZE = 0xffffffff;

/**
 * The items as one archive, built in memory. `gz` takes exactly one file: gzip has no files, only one content.
 */
async function archiveOf(items: readonly ArchiveItem[], format: ArchiveFormat): Promise<Blob> {
  const { type } = archiveFormats[format];

  switch (format) {
    case 'zip':
      return new Blob(await zipParts(items), { type });

    case 'tar':
      return new Blob(tarParts(items), { type });

    case 'tar.gz':
      return new Blob([await compressed(new Blob(tarParts(items)), 'gzip')], { type });

    case 'gz': {
      const [only] = items;

      if (items.length !== 1 || !only?.content) {
        throw new Error('Only a single file can be compressed as .gz.');
      }

      return new Blob([await compressed(only.content, 'gzip')], { type });
    }
  }
}

function compressed(content: Blob, format: CompressionFormat): Promise<Blob> {
  return new Response(content.stream().pipeThrough(new CompressionStream(format))).blob();
}

const encoder = new TextEncoder();

// tar: per item a header block, then its content filled up to whole blocks; two empty blocks end it (ustar).

function tarParts(items: readonly ArchiveItem[]): BlobPart[] {
  const parts: BlobPart[] = [];

  for (const { path, content, modified } of items) {
    const size = content?.size ?? 0;

    parts.push(tarHeader(content ? path : `${path}/`, size, modified, content ? '0' : '5'));

    if (content) {
      parts.push(content, new Uint8Array((TAR_BLOCK - (size % TAR_BLOCK)) % TAR_BLOCK));
    }
  }

  parts.push(new Uint8Array(2 * TAR_BLOCK));

  return parts;
}

function tarHeader(path: string, size: number, modified: Date, kind: '0' | '5'): Uint8Array<ArrayBuffer> {
  const header = new Uint8Array(TAR_BLOCK);
  const [prefix, name] = tarNameOf(path);
  const put = (text: string | Uint8Array, at: number) =>
    header.set(typeof text === 'string' ? encoder.encode(text) : text, at);
  const octal = (value: number, digits: number) => value.toString(8).padStart(digits, '0');

  put(name, 0);
  put(kind === '5' ? '0000755' : '0000644', 100);
  put('0000000', 108);
  put('0000000', 116);
  put(octal(size, 11), 124);
  put(octal(Math.max(0, Math.floor(modified.getTime() / 1000)), 11), 136);
  // The checksum is summed with spaces in its own place.
  put('        ', 148);
  put(kind, 156);
  put('ustar\u000000', 257);
  put(prefix, 345);
  put(`${octal(header.reduce((sum, byte) => sum + byte, 0), 6)}\u0000 `, 148);

  return header;
}

/** A path as a tar header holds it: at most 100 bytes of name, the folders before it in at most 155 more. */
function tarNameOf(path: string): [prefix: Uint8Array, name: Uint8Array] {
  const bytes = encoder.encode(path);

  if (bytes.length <= 100) {
    return [new Uint8Array(0), bytes];
  }

  // The header splits a path only at a "/".
  for (let at = bytes.indexOf(47); at !== -1; at = bytes.indexOf(47, at + 1)) {
    if (at <= 155 && bytes.length - at - 1 <= 100 && at < bytes.length - 1) {
      return [bytes.slice(0, at), bytes.slice(at + 1)];
    }
  }

  throw new Error(`"${path}" is too long for a tar archive.`);
}

// zip: per item a local header and its deflated content, then the directory of all of them and its end record.

async function zipParts(items: readonly ArchiveItem[]): Promise<BlobPart[]> {
  if (items.length > ZIP_MAX_ENTRIES) {
    throw new Error(`A zip archive holds at most ${ZIP_MAX_ENTRIES} entries.`);
  }

  const parts: BlobPart[] = [];
  const directory: Uint8Array<ArrayBuffer>[] = [];
  let offset = 0;

  for (const { path, content, modified } of items) {
    const name = encoder.encode(content ? path : `${path}/`);
    const data = content ? await compressed(content, 'deflate-raw') : new Blob([]);
    const crc = content ? crc32(new Uint8Array(await content.arrayBuffer())) : 0;
    const [time, date] = dosTimeOf(modified);

    // What the local header and the directory's entry share: the version needed, the flags (bit 11: the name is
    // UTF-8), the method (8: deflate; 0: stored), the time, the checksum, the sizes and the name's length.
    const shared = new DataView(new ArrayBuffer(26));

    shared.setUint16(0, 20, true);
    shared.setUint16(2, 0x0800, true);
    shared.setUint16(4, content ? 8 : 0, true);
    shared.setUint16(6, time, true);
    shared.setUint16(8, date, true);
    shared.setUint32(10, crc, true);
    shared.setUint32(14, data.size, true);
    shared.setUint32(18, content?.size ?? 0, true);
    shared.setUint16(22, name.length, true);

    const local = new Uint8Array(30 + name.length);

    new DataView(local.buffer).setUint32(0, 0x04034b50, true);
    local.set(new Uint8Array(shared.buffer), 4);
    local.set(name, 30);

    const entry = new Uint8Array(46 + name.length);
    const entryView = new DataView(entry.buffer);

    entryView.setUint32(0, 0x02014b50, true);
    // Made by: Unix, so the attributes below say what a folder is.
    entryView.setUint16(4, (3 << 8) | 20, true);
    entry.set(new Uint8Array(shared.buffer), 6);
    entryView.setUint32(38, (content ? 0o100644 : 0o040755) * 0x10000 + (content ? 0 : 0x10), true);
    entryView.setUint32(42, offset, true);
    entry.set(name, 46);

    parts.push(local, data);
    directory.push(entry);
    offset += local.length + data.size;

    if (offset > ZIP_MAX_SIZE) {
      throw new Error('The files are too large for a zip archive: 4 GB at most.');
    }
  }

  const end = new DataView(new ArrayBuffer(22));

  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, items.length, true);
  end.setUint16(10, items.length, true);
  end.setUint32(12, directory.reduce((sum, entry) => sum + entry.length, 0), true);
  end.setUint32(16, offset, true);

  return [...parts, ...directory, end.buffer];
}

/** A time as a zip archive has it: local, in steps of two seconds, not before 1980. */
function dosTimeOf(time: Date): [time: number, date: number] {
  const year = Math.max(1980, time.getFullYear());

  return [
    (time.getHours() << 11) | (time.getMinutes() << 5) | (time.getSeconds() >> 1),
    ((year - 1980) << 9) | ((time.getMonth() + 1) << 5) | time.getDate(),
  ];
}

let crcTable: Uint32Array | undefined;

/** The CRC-32 checksum of zip (and gzip). */
function crc32(bytes: Uint8Array): number {
  crcTable ??= Uint32Array.from({ length: 256 }, (_, index) => {
    let value = index;

    for (let bit = 0; bit < 8; bit++) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }

    return value >>> 0;
  });

  let crc = 0xffffffff;

  for (const byte of bytes) {
    crc = (crcTable[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  }

  return (crc ^ 0xffffffff) >>> 0;
}
