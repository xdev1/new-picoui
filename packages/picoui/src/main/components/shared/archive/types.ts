export type { ArchiveData, ArchiveEntry, TarOptions, ZipCompression, ZipOptions };

/** The content of a file: bytes, a `Blob` (also a `File`), or a text (written as UTF-8). */
type ArchiveData = Blob | ArrayBuffer | Uint8Array | string;

/** A file in a ZIP or a TAR. */
type ArchiveEntry = {
  /** Its path in the archive, folders separated by `/` (`notes/readme.txt`); UTF-8, not empty. */
  name: string;
  /** Its content. */
  data: ArchiveData;
  /**
   * When it was last changed; now by default. A ZIP keeps it to two seconds, between 1980 and 2107; a TAR to the
   * second.
   */
  date?: Date;
};

/**
 * How a ZIP packs its files: `'auto'` compresses a file only when that makes it smaller (a PDF or a JPEG is mostly
 * compressed already), `'deflate'` always, `'store'` never.
 */
type ZipCompression = 'auto' | 'deflate' | 'store';

/** The options of `createZip()`. */
type ZipOptions = {
  /** `'auto'` by default. */
  compression?: ZipCompression;
};

/** The options of `createTar()`. */
type TarOptions = {
  /** Compressed with gzip (a `.tar.gz` or `.tgz`); `false` by default (a plain `.tar`). */
  gzip?: boolean;
};
