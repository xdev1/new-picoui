import type { FileValue } from '../api/index.js';
import type { FolderEntry, StoredFileEntry } from './api.js';
import { joined } from './paths.js';

export type { DocumentRecord, FolderRecord, Found, FoundFile, FoundFolder };
export { bestOf, fileEntry, folderEntry, parentPath };

// The records as they are read here, whatever else the app's have.
type FolderRecord = { readonly id: string; readonly name: string; readonly parent?: string | undefined };
type DocumentRecord = { readonly id: string; readonly folder?: string | undefined; readonly file: FileValue };

type FoundFolder = FolderEntry<FolderRecord>;
type FoundFile = StoredFileEntry<DocumentRecord>;
type Found = FoundFolder | FoundFile;

// Of a name that is there, whatever it is: only a path of the app's own is checked.
const pathIn = (parent: string, name: string) => `${parent === '/' ? '' : parent}/${name}`;

/** The path of the folder that an entry is in. */
const parentPath = (path: string) => path.slice(0, path.lastIndexOf('/')) || '/';

function folderEntry(parent: string, record: FolderRecord): FoundFolder {
  const { name } = record;
  const path = pathIn(parent, name);

  return Object.freeze({ kind: 'folder', path, name, record, resolve: (within: string) => joined(path, within) });
}

function fileEntry(parent: string, record: DocumentRecord): FoundFile {
  const { name, type, size, uploadedAt, uploadedBy } = record.file;

  return Object.freeze({
    kind: 'file',
    path: pathIn(parent, name),
    name,
    type,
    size,
    uploadedAt,
    uploadedBy,
    record,
  });
}

/** Of several entries of a name in another case, the one that is written as it was asked for. */
const bestOf = <E extends Found>(entries: readonly E[], name: string): E | undefined =>
  entries.find((entry) => entry.name === name) ?? entries[0];
