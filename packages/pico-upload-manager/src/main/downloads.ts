import type { ToastsController } from 'picoui';

import type { ArchiveEntry } from './archive/index.js';
import { createGzip, createTar, createZip } from './archive/index.js';
import type { Localizer } from './texts/localizer.js';
import type { UploadedFileRow } from './uploaded-files.js';

export type { ArchiveFormat };
export { archiveFormats, archives, downloadArchive, downloadFile, downloadGzipped, messageOf };

// A ZIP (every system opens it without a tool) and a gzipped TAR.
type ArchiveFormat = 'zip' | 'tgz';

type Archive = {
  label: string;
  fileName: string;
  create: (entries: AsyncIterable<ArchiveEntry>) => Promise<Blob>;
};

/** Where a download tells what happens. */
type DownloadContext = { toasts: ToastsController; text: Localizer };

const archiveFormats: readonly ArchiveFormat[] = ['zip', 'tgz'];

/** What the files download as. */
const archives: Readonly<Record<ArchiveFormat, Archive>> = {
  zip: {
    label: 'ZIP',
    fileName: 'download.zip',
    create: (entries) => createZip(entries),
  },
  tgz: {
    label: 'TAR.GZ',
    fileName: 'download.tar.gz',
    create: (entries) => createTar(entries, { gzip: true }),
  },
};

/** A file as it is. */
function downloadFile({ url, name }: { url: string; name: string }): void {
  const link = document.createElement('a');

  link.href = url;
  link.download = name;
  link.click();
}

/** The files as one archive, also a single one: the user chose the format. */
function downloadArchive(
  rows: readonly UploadedFileRow[],
  format: ArchiveFormat,
  context: DownloadContext,
): Promise<void> {
  const { label, fileName, create } = archives[format];

  return pack(create(entriesOf(rows)), { fileName, count: rows.length, format: label }, context);
}

/** One file gzipped (`<name>.gz`). */
function downloadGzipped(row: UploadedFileRow, context: DownloadContext): Promise<void> {
  return pack(contentOf(row).then(createGzip), { fileName: `${row.name}.gz`, count: 1, format: 'GZ' }, context);
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

// A toast while packing, then done or the error.
async function pack(
  packed: Promise<Blob>,
  { fileName, count, format }: { fileName: string; count: number; format: string },
  { toasts, text }: DownloadContext,
): Promise<void> {
  let blob: Blob;

  try {
    blob = await toasts.promise(packed, {
      loading: { message: text('packing', { count, format }) },
      success: { message: text('packed', { count, format }) },
      error: (error) => ({ message: text('downloadFailed', { error: messageOf(error) }) }),
    });
  } catch {
    // Told by the toast.
    return;
  }

  const url = URL.createObjectURL(blob);

  downloadFile({ url, name: fileName });
  // Once the click has taken it.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Each file is fetched only when it is packed.
async function* entriesOf(rows: readonly UploadedFileRow[]): AsyncGenerator<ArchiveEntry> {
  for (const row of rows) {
    yield { name: row.name, data: await contentOf(row), date: row.date };
  }
}

// The page's cookies go along on its own server; another one needs CORS.
async function contentOf(row: UploadedFileRow): Promise<Blob> {
  const response = await fetch(row.url);

  if (!response.ok) {
    throw new Error(`${row.name}: ${response.status} ${response.statusText}`.trim());
  }

  return response.blob();
}
