import type { RowPage, RowQuery, UploadedFile } from '../../index.js';
import { inDateRange, localPage, matchesText, oneOf } from '../data-table/core/local-page.js';
import { constant } from '../shared/utils.js';

export type { SizeClass, UploadedFileRow };
export { DEFAULT_FILE_TYPES, pageOfFiles, rowsOf, SIZE_CLASSES, sizeClassOf, typeOf };

// A file as a row of the table: with its type (the extension in capitals), the author ('' for none) and the
// day (yyyy-mm-dd, local time) for the date filter.
type UploadedFileRow = UploadedFile & {
  type: string;
  author: string;
  day: string;
};

type SizeClass = 'small' | 'medium' | 'large';

const KB = 1024;

// The classes of the size filter: from (inclusive) and to (exclusive), in bytes.
const SIZE_CLASSES = constant(
  [
    { value: 'small', from: 0, to: 100 * KB },
    { value: 'medium', from: 100 * KB, to: KB * KB },
    { value: 'large', from: KB * KB, to: Number.POSITIVE_INFINITY },
  ] as const satisfies readonly { value: SizeClass; from: number; to: number }[],
);

// The options of the type filter without the app's own (`fileTypes`): the usual documents, archives and images.
const DEFAULT_FILE_TYPES = constant([
  'PDF',
  'DOCX',
  'XLSX',
  'PPTX',
  'TXT',
  'CSV',
  'ZIP',
  'PNG',
  'JPG',
  'JPEG',
  'GIF',
  'SVG',
  'WEBP',
]);

// "report.PDF" → "PDF"; no extension → "".
function typeOf(name: string): string {
  const dot = name.lastIndexOf('.');

  return dot > 0 ? name.slice(dot + 1).toUpperCase() : '';
}

function sizeClassOf(bytes: number): SizeClass {
  return SIZE_CLASSES.find((entry) => bytes >= entry.from && bytes < entry.to)?.value ?? 'large';
}

function rowsOf(files: readonly UploadedFile[]): readonly UploadedFileRow[] {
  return files.map((file) => ({
    ...file,
    type: typeOf(file.name),
    author: file.author ?? '',
    day: isoDay(file.date),
  }));
}

// The search, the filters, the sort and the page, in memory: the service gives all files at once.
function pageOfFiles(rows: readonly UploadedFileRow[], query: RowQuery): RowPage<UploadedFileRow> {
  return localPage(rows, query, {
    search: ['name', 'type', 'author'],
    filters: {
      name: (row, value) => matchesText(row.name, value),
      type: (row, value) => oneOf(row.type, value),
      author: (row, value) => matchesText(row.author, value),
      size: (row, value) => oneOf(sizeClassOf(row.size), value),
      date: (row, value) => inDateRange(row.day, value),
    },
    sortValue: {
      date: (row) => row.date.getTime(),
      author: (row) => row.author.toLowerCase(),
      name: (row) => row.name.toLowerCase(),
    },
  });
}

function isoDay(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
