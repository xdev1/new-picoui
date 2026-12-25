import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';

import type {
  FileCriteria,
  FileSortKey,
  Folder,
  MediaFile,
  Page,
  Paging,
  Sort,
} from '../../main/file-center/domain/index.js';
import {
  isInside,
  kindOf,
  liveFolderIds,
  matchesFile,
  ROOT_ID,
  sortFiles,
  typeOf,
} from '../../main/file-center/domain/index.js';
import { EVERYBODY } from '../../main/file-center/infra/http/api.js';
import { changeAll, nameOf } from './changes.js';
import { FileCenterError } from './file-center-error.js';

export type { LibraryUser, ModifiedRange };
export { FileLibrary };

type LibraryUser = {
  readonly id: string;
  readonly name: string;
  readonly groupIds: readonly string[];
};

/** Moments in UTC; `before` is not included. */
type ModifiedRange = { readonly from?: string; readonly before?: string };

type FolderRow = {
  readonly id: string;
  readonly parentId: string | null;
  readonly name: string;
  readonly owner: string;
  readonly createdAt: string;
  readonly deletedAt: string | null;
  readonly isFavorite: number;
  readonly mayEdit: number;
};

type FileRow = {
  readonly id: string;
  readonly folderId: string;
  readonly name: string;
  readonly size: number;
  readonly owner: string;
  readonly modifiedAt: string;
  readonly deletedAt: string | null;
  readonly isFavorite: number;
};

/**
 * The folders and the files as one user has them: what is in a storage none of their groups may view is not there
 * for them. Read anew for each request, so a change of the access counts at once.
 *
 * Each change is made as a whole or not at all.
 */
class FileLibrary {
  readonly #database: DatabaseSync;
  readonly #user: LibraryUser;

  constructor(database: DatabaseSync, user: LibraryUser) {
    this.#database = database;
    this.#user = user;
  }

  /** With the root, whose children are the storages. */
  listFolders(): readonly Folder[] {
    const { folders, live } = this.#readTree();

    return folders.filter(({ id }) => live.has(id));
  }

  /** Those in the trash, and those inside them; only of the storages the user may edit. */
  listTrashedFolders(): readonly Folder[] {
    const { folders, live, isEditable } = this.#readTree();

    return folders.filter(({ id }) => !live.has(id) && isEditable(id));
  }

  findFiles(
    criteria: FileCriteria,
    { from, before }: ModifiedRange,
    sort: Sort<FileSortKey> | undefined,
    { offset, limit }: Paging,
  ): Page<MediaFile> {
    const { live } = this.#readTree();
    const { folderId } = criteria;
    const folderIds = folderId === undefined ? [...live] : live.has(folderId) ? [folderId] : [];

    const found = this.#listFiles(folderIds).filter((file) =>
      file.deletedAt === undefined
      && (from === undefined || file.modified >= from)
      && (before === undefined || file.modified < before)
      && matchesFile(file, criteria)
    );

    const sorted = sort === undefined ? found : sortFiles(found, sort);

    return { items: sorted.slice(offset, offset + limit), total: found.length };
  }

  /** The files in the trash, and those in a folder that is; only of the storages the user may edit. */
  listTrashedFiles(): readonly MediaFile[] {
    const { folders, live, isEditable } = this.#readTree();
    const editable = folders.filter(({ id }) => isEditable(id)).map(({ id }) => id);

    return this.#listFiles(editable).filter(({ folderId, deletedAt }) =>
      deletedAt !== undefined || !live.has(folderId)
    );
  }

  /** How many files are in each folder the user sees, by its id; none: no entry. */
  countFiles(): Readonly<Record<string, number>> {
    const rows = this.#database.prepare(`
      SELECT folder_id AS folderId, count(*) AS count FROM file
      WHERE deleted_at IS NULL AND folder_id IN (SELECT value FROM json_each(?)) GROUP BY folder_id
    `).all(JSON.stringify([...this.#readTree().live])) as unknown as readonly {
      readonly folderId: string;
      readonly count: number;
    }[];

    return Object.fromEntries(rows.map(({ folderId, count }) => [folderId, count]));
  }

  /** Everyone who owns a file the user sees, by their names. */
  listOwners(): readonly string[] {
    const owners = this.#listFiles([...this.#readTree().live])
      .filter(({ deletedAt }) => deletedAt === undefined)
      .map(({ owner }) => owner);

    return [...new Set(owners)].sort((a, b) => a.localeCompare(b, 'en'));
  }

  /** A file to download; one in the trash only for who may restore it. */
  findFile(id: string): MediaFile {
    const { live, isEditable } = this.#readTree();
    const file = this.#findFile(id);

    if (file.deletedAt === undefined && live.has(file.folderId) || isEditable(file.folderId)) {
      return file;
    }

    throw new FileCenterError('not-found');
  }

  createFolder(parentId: string, name: string): Folder {
    const id = randomUUID();

    changeAll(this.#database, () => {
      const parent = this.checkTarget(parentId);

      this.#database.prepare(`
        INSERT INTO folder (id, storage_id, parent_id, name, owner, created_at) VALUES (?, ?, ?, ?, ?, ?)
      `).run(id, parent.storageId, parentId, this.#checkName(parentId, name), this.#user.name, now());
    });

    return this.#findLiveFolder(id);
  }

  renameFolder(id: string, name: string): Folder {
    changeAll(this.#database, () => {
      const { parentId } = this.#checkFolder(id);

      this.#database.prepare('UPDATE folder SET name = ? WHERE id = ?').run(this.#checkName(parentId, name, id), id);
    });

    return this.#findLiveFolder(id);
  }

  renameFile(id: string, name: string): MediaFile {
    changeAll(this.#database, () => {
      this.#checkFile(id);
      this.#database.prepare('UPDATE file SET name = ? WHERE id = ?').run(nameOf(name), id);
    });

    return this.#findFile(id);
  }

  /** Also into another storage; the user must be allowed to edit both. */
  moveFolders(ids: readonly string[], parentId: string): void {
    changeAll(this.#database, () => {
      const { storageId } = this.checkTarget(parentId);

      for (const id of ids) {
        const { name } = this.#checkFolder(id);

        if (isInside(this.#readTree().folders, parentId, id)) {
          throw new FileCenterError('into-itself');
        }

        this.#checkName(parentId, name, id);
        this.#database.prepare('UPDATE folder SET parent_id = ? WHERE id = ?').run(parentId, id);
        // What is in it, too, also what is in the trash there.
        this.#database.prepare(`
          WITH RECURSIVE inside (id) AS (
            SELECT ? UNION SELECT folder.id FROM folder JOIN inside ON folder.parent_id = inside.id
          )
          UPDATE folder SET storage_id = ? WHERE id IN inside
        `).run(id, storageId);
      }
    });
  }

  moveFiles(ids: readonly string[], folderId: string): void {
    changeAll(this.#database, () => {
      this.checkTarget(folderId);

      for (const id of ids) {
        this.#checkFile(id);
        this.#database.prepare('UPDATE file SET folder_id = ? WHERE id = ?').run(folderId, id);
      }
    });
  }

  /** Into the trash, with everything in them. */
  trashFolders(ids: readonly string[]): void {
    changeAll(this.#database, () => {
      // All of them first: one may be inside another.
      ids.forEach((id) => this.#checkFolder(id));
      ids.forEach((id) => this.#database.prepare('UPDATE folder SET deleted_at = ? WHERE id = ?').run(now(), id));
    });
  }

  trashFiles(ids: readonly string[]): void {
    changeAll(this.#database, () => {
      for (const id of ids) {
        this.#checkFile(id);
        this.#database.prepare('UPDATE file SET deleted_at = ? WHERE id = ?').run(now(), id);
      }
    });
  }

  /** Back where they were, unless that is in the trash itself. */
  restoreFolders(ids: readonly string[]): void {
    changeAll(this.#database, () => {
      for (const id of ids) {
        const { parentId, name } = this.#checkTrashedFolder(id);

        this.#checkParent(parentId);
        this.#checkName(parentId, name, id);
        this.#database.prepare('UPDATE folder SET deleted_at = NULL WHERE id = ?').run(id);
      }
    });
  }

  restoreFiles(ids: readonly string[]): void {
    changeAll(this.#database, () => {
      for (const id of ids) {
        this.#checkParent(this.#checkTrashedFile(id).folderId);
        this.#database.prepare('UPDATE file SET deleted_at = NULL WHERE id = ?').run(id);
      }
    });
  }

  /** Deletes them for good, only from the trash; the ids of the files whose contents go. */
  purgeFolders(ids: readonly string[]): readonly string[] {
    return changeAll(this.#database, () => {
      const { folders } = this.#readTree();
      const gone = folders.filter(({ id }) => ids.some((each) => isInside(folders, id, each))).map(({ id }) => id);

      // The uploads that were on their way there, too.
      const contents = this.#database.prepare(`
        SELECT id FROM file WHERE folder_id IN (SELECT value FROM json_each(?1))
        UNION ALL SELECT id FROM upload WHERE folder_id IN (SELECT value FROM json_each(?1))
      `).all(JSON.stringify(gone)) as { readonly id: string }[];

      ids.forEach((id) => this.#checkTrashedFolder(id));
      ids.forEach((id) => this.#database.prepare('DELETE FROM folder WHERE id = ?').run(id));

      return contents.map(({ id }) => id);
    });
  }

  purgeFiles(ids: readonly string[]): readonly string[] {
    return changeAll(this.#database, () => {
      for (const id of ids) {
        this.#checkTrashedFile(id);
        this.#database.prepare('DELETE FROM file WHERE id = ?').run(id);
      }

      return ids;
    });
  }

  /** The user's own mark, so also where they may only look. */
  markFolders(ids: readonly string[], isFavorite: boolean): void {
    changeAll(this.#database, () => {
      for (const id of ids) {
        this.#findLiveFolder(id);
        this.#mark('folder', id, isFavorite);
      }
    });
  }

  markFiles(ids: readonly string[], isFavorite: boolean): void {
    changeAll(this.#database, () => {
      for (const id of ids) {
        this.#findLiveFile(id);
        this.#mark('file', id, isFavorite);
      }
    });
  }

  /** The folder something is put into: not the root, outside the trash, and the user may edit it. */
  checkTarget(id: string): { readonly storageId: string } {
    this.#findLiveFolder(id);

    if (id === ROOT_ID) {
      throw new FileCenterError('storage');
    }

    this.#checkEditable(id);

    return this.#database.prepare('SELECT storage_id AS storageId FROM folder WHERE id = ?').get(id) as {
      readonly storageId: string;
    };
  }

  #checkFolder(id: string): Folder {
    const folder = this.#findLiveFolder(id);

    if (id === ROOT_ID || folder.storage === true) {
      throw new FileCenterError('storage');
    }

    this.#checkEditable(id);

    return folder;
  }

  #checkFile(id: string): MediaFile {
    const file = this.#findLiveFile(id);

    this.#checkEditable(file.folderId);

    return file;
  }

  #checkTrashedFolder(id: string): Folder {
    const { folders, isEditable } = this.#readTree();
    const folder = folders.find((each) => each.id === id);

    if (folder?.deletedAt === undefined || !isEditable(id)) {
      throw new FileCenterError('not-found');
    }

    return folder;
  }

  #checkTrashedFile(id: string): MediaFile {
    const file = this.#findFile(id);

    if (file.deletedAt === undefined || !this.#readTree().isEditable(file.folderId)) {
      throw new FileCenterError('not-found');
    }

    return file;
  }

  #checkEditable(folderId: string): void {
    if (!this.#readTree().isEditable(folderId)) {
      throw new FileCenterError('read-only');
    }
  }

  #checkParent(id: string | null): void {
    if (id === null || !this.#readTree().live.has(id)) {
      throw new FileCenterError('parent-in-trash');
    }
  }

  // The name of a folder in `parentId`: no other one there has it, whatever its case.
  #checkName(parentId: string | null, text: string, id?: string): string {
    const name = nameOf(text);
    const { folders, live } = this.#readTree();

    const isTaken = folders.some((folder) =>
      folder.parentId === parentId && folder.id !== id && live.has(folder.id)
      && folder.name.toLowerCase() === name.toLowerCase()
    );

    if (isTaken) {
      throw new FileCenterError('name-taken');
    }

    return name;
  }

  #findLiveFolder(id: string): Folder {
    const { folders, live } = this.#readTree();
    const folder = folders.find((each) => each.id === id);

    if (folder === undefined || !live.has(id)) {
      throw new FileCenterError('not-found');
    }

    return folder;
  }

  #findLiveFile(id: string): MediaFile {
    const file = this.#findFile(id);

    if (file.deletedAt !== undefined || !this.#readTree().live.has(file.folderId)) {
      throw new FileCenterError('not-found');
    }

    return file;
  }

  // Also one in the trash; never one of a storage the user may not view.
  #findFile(id: string): MediaFile {
    const row = this.#database.prepare(`${selectFiles} WHERE file.id = ?`).get(this.#user.id, id) as
      | FileRow
      | undefined;

    if (row === undefined || !this.#readTree().folders.some((folder) => folder.id === row.folderId)) {
      throw new FileCenterError('not-found');
    }

    return fileOf(row);
  }

  #listFiles(folderIds: readonly string[]): readonly MediaFile[] {
    const rows = this.#database.prepare(`
      ${selectFiles} WHERE file.folder_id IN (SELECT value FROM json_each(?)) ORDER BY file.rowid
    `).all(this.#user.id, JSON.stringify(folderIds)) as unknown as readonly FileRow[];

    return rows.map(fileOf);
  }

  // Every folder of the storages the user may view, also those in the trash. They are few, unlike the files.
  #readTree(): {
    readonly folders: readonly Folder[];
    readonly live: ReadonlySet<string>;
    readonly isEditable: (folderId: string) => boolean;
  } {
    const rows = this.#database.prepare(`
      WITH access AS (
        SELECT storage_id, max(level = 'edit') AS may_edit FROM storage_access
        WHERE group_id IN (SELECT value FROM json_each(?)) GROUP BY storage_id
      )
      SELECT folder.id, folder.parent_id AS parentId, folder.name, folder.owner,
        folder.created_at AS createdAt, folder.deleted_at AS deletedAt, access.may_edit AS mayEdit,
        EXISTS (SELECT 1 FROM folder_favorite WHERE user_id = ? AND folder_id = folder.id) AS isFavorite
      FROM folder JOIN access ON access.storage_id = folder.storage_id
      ORDER BY folder.rowid
    `).all(
      JSON.stringify([EVERYBODY, ...this.#user.groupIds]),
      this.#user.id,
    ) as unknown as readonly FolderRow[];

    const folders = [root, ...rows.map(folderOf)];
    const editable = new Set(rows.filter(({ mayEdit }) => mayEdit === 1).map(({ id }) => id));

    return { folders, live: liveFolderIds(folders), isEditable: (id) => editable.has(id) };
  }

  #mark(kind: 'file' | 'folder', id: string, isFavorite: boolean): void {
    this.#database.prepare(
      isFavorite
        ? `INSERT OR IGNORE INTO ${kind}_favorite (user_id, ${kind}_id) VALUES (?, ?)`
        : `DELETE FROM ${kind}_favorite WHERE user_id = ? AND ${kind}_id = ?`,
    ).run(this.#user.id, id);
  }
}

const root: Folder = {
  id: ROOT_ID,
  parentId: null,
  name: 'Files',
  created: new Date(0).toISOString(),
  owner: '',
};

const selectFiles = `
  SELECT file.id, file.folder_id AS folderId, file.name, file.size, file.owner, file.modified_at AS modifiedAt,
    file.deleted_at AS deletedAt,
    EXISTS (SELECT 1 FROM file_favorite WHERE user_id = ? AND file_id = file.id) AS isFavorite
  FROM file
`;

const now = () => new Date().toISOString();

const folderOf = (row: FolderRow): Folder => ({
  id: row.id,
  parentId: row.parentId ?? ROOT_ID,
  name: row.name,
  created: row.createdAt,
  owner: row.owner,
  ...(row.parentId === null ? { storage: true } : {}),
  ...(row.parentId === null && row.mayEdit === 0 ? { readOnly: true } : {}),
  ...(row.isFavorite === 1 ? { favorite: true } : {}),
  ...(row.deletedAt === null ? {} : { deletedAt: row.deletedAt }),
});

const fileOf = (row: FileRow): MediaFile => ({
  id: row.id,
  folderId: row.folderId,
  name: row.name,
  type: typeOf(row.name),
  kind: kindOf(row.name),
  size: row.size,
  modified: row.modifiedAt,
  owner: row.owner,
  ...(row.isFavorite === 1 ? { favorite: true } : {}),
  ...(row.deletedAt === null ? {} : { deletedAt: row.deletedAt }),
});
