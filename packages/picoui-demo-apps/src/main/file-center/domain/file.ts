import type { Page, Paging, Range, Sort } from './query.js';

export type { FileCriteria, FileDetails, FileKind, FileRepository, FileSortKey, MediaFile };
export { fileKinds, fileSortKeys, kindOf, matchesFile, sortFiles, typeOf };

// What a file is, by its extension.
const fileKinds = ['image', 'video', 'audio', 'document', 'spreadsheet', 'presentation', 'archive', 'other'] as const;

type FileKind = (typeof fileKinds)[number];

// A file of the media library, in one folder.
type MediaFile = {
  id: string;
  folderId: string;
  name: string;
  // The extension in capitals (`PDF`), or `FILE` without one.
  type: string;
  kind: FileKind;
  // In bytes.
  size: number;
  // An ISO date and time.
  modified: string;
  owner: string;
  // Marked as a favorite (2026-10-08): the module Favorites lists it.
  favorite?: true;
  // In the trash since then (2026-10-08; a local date and time); its `folderId` is where it was deleted from, and
  // where a restore puts it back.
  deletedAt?: string;
};

// More about a file, loaded on demand (made up, but stable per file).
type FileDetails = {
  description: string;
  tags: readonly string[];
  versions: number;
  downloads: number;
  checksum: string;
  // Images and videos: `1920 × 1080`.
  dimensions?: string;
  // Videos and audio: `3:42`.
  duration?: string;
};

// What files can be searched by. `text`: the name contains it (ignoring the case).
type FileCriteria = {
  folderId?: string;
  text?: string;
  kinds?: readonly FileKind[];
  owners?: readonly string[];
  modified?: Range<string>;
  // Only the favorites.
  favorite?: true;
};

// What the files can be sorted by.
const fileSortKeys = ['name', 'type', 'size', 'modified', 'owner'] as const;

type FileSortKey = (typeof fileSortKeys)[number];

// The files, independent of where they are kept. Everything but `trash()` sees only the files outside the trash
// (neither in it nor in a folder that is).
interface FileRepository {
  find(
    criteria: FileCriteria,
    sort: Sort<FileSortKey> | undefined,
    paging: Paging,
    signal?: AbortSignal,
  ): Promise<Page<MediaFile>>;
  // How many files are in each folder, by its id; none: no entry.
  counts(signal?: AbortSignal): Promise<Readonly<Partial<Record<string, number>>>>;
  // Everyone who owns a file.
  owners(signal?: AbortSignal): Promise<readonly string[]>;
  // `undefined`: no more is known of it.
  details(id: string, signal?: AbortSignal): Promise<FileDetails | undefined>;
  // What is in the file, to download it. Left out: there is nothing behind the files.
  content?(id: string): Promise<Blob>;
  // An upload into a folder: reports its progress (0 to 1), and ends with the id of the staged file (not in the
  // folder yet): `commit` adds staged files, `discard` drops them. Not into the root (it holds only storages).
  upload(folderId: string, file: File, onProgress: (fraction: number) => void, signal: AbortSignal): Promise<string>;
  commit(ids: readonly string[]): Promise<readonly MediaFile[]>;
  discard(ids: readonly string[]): void;
  // The name is trimmed; an empty one is refused. The type and the kind follow the new extension.
  rename(id: string, name: string): Promise<MediaFile>;
  // Not into the root.
  move(ids: readonly string[], folderId: string): Promise<void>;
  // Into the trash.
  delete(ids: readonly string[]): Promise<void>;
  // The files in the trash, and those in a folder that is.
  trash(signal?: AbortSignal): Promise<readonly MediaFile[]>;
  // Out of the trash, back where they were. Refused while that folder is in the trash.
  restore(ids: readonly string[]): Promise<void>;
  // Deleted for good (only from the trash).
  purge(ids: readonly string[]): Promise<void>;
  // Marks files as favorites, or unmarks them.
  setFavorite(ids: readonly string[], favorite: boolean): Promise<void>;
}

const extensions: Readonly<Record<Exclude<FileKind, 'other'>, readonly string[]>> = {
  image: ['JPG', 'JPEG', 'PNG', 'GIF', 'SVG', 'WEBP', 'HEIC', 'TIFF'],
  video: ['MP4', 'MOV', 'WEBM', 'AVI', 'MKV'],
  audio: ['MP3', 'WAV', 'M4A', 'FLAC', 'OGG'],
  document: ['PDF', 'DOC', 'DOCX', 'TXT', 'MD', 'RTF', 'ODT'],
  spreadsheet: ['XLS', 'XLSX', 'CSV', 'ODS'],
  presentation: ['PPT', 'PPTX', 'KEY', 'ODP'],
  archive: ['ZIP', 'TAR', 'GZ', '7Z', 'RAR'],
};

// The extension in capitals, or `FILE` for a name without one.
function typeOf(name: string): string {
  const dot = name.lastIndexOf('.');

  return dot > 0 && dot < name.length - 1 ? name.slice(dot + 1).toUpperCase() : 'FILE';
}

function kindOf(name: string): FileKind {
  const type = typeOf(name);

  return (Object.entries(extensions) as [FileKind, readonly string[]][]).find(([, types]) => types.includes(type))?.[0]
    ?? 'other';
}

// Whether a file (outside the trash) is one the criteria ask for.
function matchesFile(
  file: MediaFile,
  { folderId, text = '', kinds, owners, modified, favorite }: FileCriteria,
): boolean {
  const { from, to } = modified ?? {};
  const day = file.modified.slice(0, 10);

  return (folderId === undefined || file.folderId === folderId)
    && file.name.toLowerCase().includes(text.trim().toLowerCase())
    && (kinds === undefined || kinds.length === 0 || kinds.includes(file.kind))
    && (owners === undefined || owners.length === 0 || owners.includes(file.owner))
    && (from === undefined || day >= from)
    && (to === undefined || day <= to)
    && (favorite === undefined || file.favorite === true);
}

function sortFiles(files: readonly MediaFile[], { key, direction }: Sort<FileSortKey>): readonly MediaFile[] {
  const factor = direction === 'asc' ? 1 : -1;
  const { compare } = new Intl.Collator('en', { numeric: true });

  return files.toSorted((a, b) => factor * (key === 'size' ? a.size - b.size : compare(a[key], b[key])));
}
