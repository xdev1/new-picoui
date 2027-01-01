import type { Entity, Field, FileValue, UploadOptions, WriteResult } from '../api/index.js';

export type { DocumentEntity, FileEntry, FileSystem, FolderEntity, FolderEntry, ListOptions, StoredFileEntry };

/** An entity of folders: each has a name, and the folder it is in (`partOf`, not required). */
type FolderEntity = Entity<
  // biome-ignore lint/suspicious/noExplicitAny: an entity of any name.
  any,
  { readonly name: Field<string>; readonly parent: Field<string> }
>;

/**
 * An entity of files: each has its folder (`partOf`; where that is not required, files may be at
 * the top) and its file.
 */
type DocumentEntity = Entity<
  // biome-ignore lint/suspicious/noExplicitAny: an entity of any name.
  any,
  { readonly folder: Field<string>; readonly file: Field<FileValue> }
>;

/** A folder that was found: `F` its record. */
type FolderEntry<F = unknown> = {
  readonly kind: 'folder';
  readonly path: string;
  readonly name: string;
  readonly record: F;
  /** The path of what is in this folder, there or not: `resolve('2027/plan.pdf')`. */
  resolve(path: string): string;
};

/** A file that was found, without its content: `D` its record. */
type StoredFileEntry<D = unknown> = {
  readonly kind: 'file';
  readonly path: string;
  readonly name: string;
  /** The content's: `application/pdf`. */
  readonly type: string;
  /** In bytes. */
  readonly size: number;
  /** When this content came, and from whom; not when there was first a file here. */
  readonly uploadedAt: Temporal.Instant;
  readonly uploadedBy: string;
  readonly record: D;
};

/** What was found at a path: a folder or a file, by its `kind`. */
type FileEntry<F = unknown, D = unknown> = FolderEntry<F> | StoredFileEntry<D>;

type ListOptions<F = unknown, D = unknown, K extends FileEntry['kind'] = FileEntry['kind']> = {
  /** With all that is in the folders within it; each folder is followed by what is in it. */
  readonly recursive?: boolean;
  /** Only the files, or only the folders. With `file`, the folders are still gone through. */
  readonly kind?: K;
  /** Which files are in the list. */
  readonly fileFilter?: (file: StoredFileEntry<D>) => boolean;
  /** Which folders are in the list; nothing of another one is, either. */
  readonly folderFilter?: (folder: FolderEntry<F>) => boolean;
};

/**
 * Folders and files by their paths. A path begins with `/` and has no `.` or `..` (else a
 * `RangeError`); like every text that is looked for, it is found whatever its case and its accents.
 * An entry in its place is found by its id, also where it was moved meanwhile.
 *
 * What a user may not see is not there. A change gives a result like every write of the data.
 */
type FileSystem<F = unknown, D = unknown> = {
  /**
   * What is in a folder, the folders first, each kind by its names; nothing where there is no such
   * folder. `/` is the top. The paths in the list of an entry begin with the entry's.
   */
  list<const K extends FileEntry['kind'] = FileEntry['kind']>(
    folder: string | FolderEntry<F>,
    options?: ListOptions<F, D, K>,
  ): Promise<readonly Extract<FileEntry<F, D>, { readonly kind: K }>[]>;
  /** What is there now; `undefined` for nothing, and for `/`, which has no record. */
  stat(path: string | FileEntry<F, D>): Promise<FileEntry<F, D> | undefined>;
  /** Where a file's content is loaded from; `undefined` where there is no such file. */
  url(file: string | StoredFileEntry<D>): Promise<string | undefined>;
  /** Makes a folder, and those above it that are missing. One that is there is given back. */
  createFolder(path: string): Promise<WriteResult<FolderEntry<F>>>;
  /** Stores a content in a folder that is there: as a new file, or in place of the one's before. */
  write(
    file: string | StoredFileEntry<D>,
    content: File,
    options?: UploadOptions,
  ): Promise<WriteResult<StoredFileEntry<D>>>;
  /**
   * Moves or renames a file, or a folder with all that is in it. `to` is the whole new path, in a
   * folder that is there. What is at it already is not replaced: `invalid`, with the code `unique`.
   */
  move(from: string | FileEntry<F, D>, to: string): Promise<WriteResult<FileEntry<F, D>>>;
  /** Deletes a file, or a folder with all that is in it. */
  remove(path: string | FileEntry<F, D>): Promise<WriteResult<undefined>>;
};
