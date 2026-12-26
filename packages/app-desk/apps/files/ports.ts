import type { AppHost } from '../../src/main/apps.js';
import type { Mount, MountOp, MountOptions, MountSettings } from './mounts.js';

export type { EntryKind, FileRecord, FilesPort, Folder, MountsPort };
export { filesOf, mountsOf };

/** A folder of the workspace's own storage; they nest to any depth. */
type Folder = {
  id: string;
  /** The folder it is in; `null`: at the top. */
  parent: string | null;
  name: string;
  /** In the trash since then; `null`: not deleted. */
  deleted_at: string | null;
};

/** A file of the workspace's own storage, as the backend keeps it. */
type FileRecord = {
  id: string;
  folder: string | null;
  name: string;
  size: number;
  type: string;
  uploaded_at: string;
  deleted_at: string | null;
  /** Who uploaded it; none: the account is gone. */
  uploader: { name: string } | null;
};

/** What a change names beside an id: a folder or a file. */
type EntryKind = 'folder' | 'file';

/** The workspace's own storage: its folders and files, shared by its members, and the user's own favorites. */
type FilesPort = {
  /** Every folder, also those in the trash, by name. */
  folders(): Promise<Folder[]>;
  /** The ids of the user's favorites, files and folders. */
  favorites(): Promise<string[]>;
  /** The files of a folder (`null`: of the top) that are not in the trash. */
  filesIn(folder: string | null): Promise<FileRecord[]>;
  /** The files added last that are not in the trash, at most `count`. */
  recentFiles(count: number): Promise<FileRecord[]>;
  /** The files of the ids that are not in the trash. */
  filesOf(ids: readonly string[]): Promise<FileRecord[]>;
  /** The files in the trash. */
  deletedFiles(): Promise<FileRecord[]>;
  /** The size and the media type of every file that is not in the trash. */
  sizes(): Promise<{ size: number; type: string }[]>;

  /** Stores a file in a folder (`null`: at the top), the user its uploader; its id. Never a file without content. */
  addFile(folder: string | null, file: File): Promise<string>;
  contentOf(id: string): Promise<Blob>;
  /** Deletes files for good, with their contents; one that is gone already is left out. */
  removeFiles(ids: readonly string[]): Promise<void>;
  /**
   * Deletes a folder for good, with everything in it; one that is gone already is left out. `subtree`: the ids
   * of the folder and of every folder in it.
   */
  removeFolder(id: string, subtree: readonly string[]): Promise<void>;

  addFolder(parent: string | null, name: string): Promise<void>;
  rename(kind: EntryKind, id: string, name: string): Promise<void>;
  /** Puts the entry into a folder (`null`: at the top). */
  move(kind: EntryKind, id: string, folder: string | null): Promise<void>;
  /** Puts the entry into the trash, or back; with `toTop` also out of its folder. */
  setDeleted(kind: EntryKind, id: string, deleted: boolean, toTop: boolean): Promise<void>;
  /** Marks the entry as a favorite of the user's, or no longer. */
  setFavorite(kind: EntryKind, id: string, favorite: boolean): Promise<void>;
};

/** The tenant's mount points: storages outside the workspace's own, set by its administrators. */
type MountsPort = {
  /** The mount points, by name. */
  list(): Promise<Mount[]>;
  /** Makes a mount point (`id` null) or changes one; a name that is taken is refused. */
  save(id: string | null, settings: MountSettings): Promise<void>;
  /** Takes a mount point away; what its storage has stays there. */
  remove(id: string): Promise<void>;
  /**
   * Asks a mount's storage: `list` gives the folder's entries (`MountEntry`), `download` the file's content,
   * `upload` stores `body` as the file, `mkdir`, `move` (to the path `to`) and `delete` change it. The paths
   * start at `/`, the mount's top.
   */
  ask(mount: Mount, op: MountOp, path: string, options?: MountOptions): Promise<unknown>;
};

type Place = Pick<AppHost, 'backend' | 'tenant' | 'user' | 'files'>;

/** The workspace's own storage on the backend the app runs on: only its adapter is loaded. */
async function filesOf({ backend, tenant, user, files }: Place): Promise<FilesPort> {
  return backend.kind === 'supabase'
    ? (await import('./infra/supabase.js')).filesOf(backend.client, tenant.id, files)
    : (await import('./infra/in-memory.js')).filesOf(tenant.id, user, files);
}

/** The tenant's mount points on the backend the app runs on. */
async function mountsOf({ backend, tenant }: Pick<AppHost, 'backend' | 'tenant'>): Promise<MountsPort> {
  return backend.kind === 'supabase'
    ? (await import('./infra/supabase.js')).mountsOf(backend.client, tenant.id)
    : (await import('./infra/in-memory.js')).mountsOf();
}
