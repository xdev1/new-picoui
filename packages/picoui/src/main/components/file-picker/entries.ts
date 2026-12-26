import type {
  FilePickerColumn,
  FilePickerColumnId,
  FilePickerEntry,
} from '../../api/elements/file-picker/file-picker-element.js';
import type { createLocalizer } from '../shared/texts.js';
import { constant } from '../shared/utils.js';

export type { EntrySort, Localizer };
export { acceptsEntry, columnsOf, matchesQuery, NAME_COLUMN, sortEntries, typeOf };

// What the picker does with the entries a service gave, without any DOM: the columns, the order, the type filter and
// the search of the names.

// The package's texts in the provider's language.
type Localizer = ReturnType<typeof createLocalizer>;

/** The column the entries are sorted by, and whether from Z to A. */
type EntrySort = {
  readonly column: string;
  readonly isDescending: boolean;
};

const NAME_COLUMN = 'name';

const sizeUnits = constant(['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte']);

// The media types of the usual extensions, for a filter like `image/*` and a file without a `mediaType`.
const mediaTypes: Readonly<Record<string, string>> = constant({
  avif: 'image/avif',
  gif: 'image/gif',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  png: 'image/png',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  csv: 'text/csv',
  html: 'text/html',
  md: 'text/markdown',
  txt: 'text/plain',
  json: 'application/json',
  pdf: 'application/pdf',
  zip: 'application/zip',
});

// "report.PDF": "pdf"; without one: "".
function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');

  return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
}

/** An entry's type as it is shown: its own, else "Folder", or a file's extension in capitals. */
function typeOf(entry: FilePickerEntry, text: Localizer): string {
  return entry.type
    ?? (entry.kind === 'folder' ? text('filePickerFolder', null) : extensionOf(entry.name).toUpperCase());
}

/** Whether a type filter shows an entry (`accept`, like a file input's): every folder, and the files that fit. */
function acceptsEntry(entry: FilePickerEntry, accept: string): boolean {
  const patterns = accept.split(',').map((pattern) => pattern.trim().toLowerCase()).filter((pattern) => pattern !== '');

  if (entry.kind === 'folder' || patterns.length === 0) {
    return true;
  }

  const extension = extensionOf(entry.name);
  const mediaType = (entry.mediaType ?? mediaTypes[extension] ?? '').toLowerCase();

  return patterns.some((pattern) =>
    pattern.startsWith('.')
      ? pattern.slice(1) === extension
      : pattern.endsWith('/*')
      ? mediaType.startsWith(pattern.slice(0, -1))
      : pattern === mediaType
  );
}

/** Whether an entry's name has every typed word. */
function matchesQuery(entry: FilePickerEntry, query: string): boolean {
  const name = entry.name.toLowerCase();

  return query.toLowerCase().split(/\s+/).every((word) => name.includes(word));
}

/**
 * The columns after the name, as they are shown: the picker's own by their id, in the language now, and the
 * app's.
 */
function columnsOf(
  columns: readonly (FilePickerColumnId | FilePickerColumn)[],
  text: Localizer,
  locale: string,
): readonly FilePickerColumn[] {
  const own: Readonly<Record<FilePickerColumnId, FilePickerColumn>> = {
    type: {
      id: 'type',
      label: text('filePickerColumnType', null),
      value: (entry) => typeOf(entry, text),
    },
    size: {
      id: 'size',
      label: text('filePickerColumnSize', null),
      value: ({ size }) => (size === undefined ? '' : formatSize(size, locale)),
      sortValue: ({ size }) => size ?? -1,
      align: 'end',
    },
    date: {
      id: 'date',
      label: text('filePickerColumnDate', null),
      value: ({ date }) => (date === undefined ? '' : formatDate(date, locale)),
      sortValue: ({ date }) => date?.getTime() ?? 0,
    },
  };

  return columns.map((column) => (typeof column === 'string' ? own[column] : column));
}

/** The entries in a column's order, the folders first; equal ones by their names. */
function sortEntries(
  entries: readonly FilePickerEntry[],
  { column: id, isDescending }: EntrySort,
  columns: readonly FilePickerColumn[],
  locale: string,
): readonly FilePickerEntry[] {
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' });
  const column = columns.find((each) => each.id === id);
  const valueOf = column === undefined ? undefined : (column.sortValue ?? column.value);

  const compare = (a: FilePickerEntry, b: FilePickerEntry) => {
    const [first, second] = valueOf === undefined ? ['', ''] : [valueOf(a), valueOf(b)];

    return typeof first === 'number' && typeof second === 'number'
      ? first - second
      : collator.compare(String(first), String(second));
  };

  return entries.toSorted((a, b) =>
    Number(b.kind === 'folder') - Number(a.kind === 'folder')
    || (isDescending ? -1 : 1) * (compare(a, b) || collator.compare(a.name, b.name))
  );
}

// A size in bytes with the unit that fits (1 kB = 1024 bytes).
function formatSize(bytes: number, locale: string): string {
  let value = bytes;
  let unit = 0;

  while (value >= 1024 && unit < sizeUnits.length - 1) {
    value /= 1024;
    unit++;
  }

  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: sizeUnits[unit] ?? 'byte',
    unitDisplay: 'short',
    maximumFractionDigits: unit === 0 ? 0 : 1,
  }).format(value);
}

function formatDate(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date);
}
