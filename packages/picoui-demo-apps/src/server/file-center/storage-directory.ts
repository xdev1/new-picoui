import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';

import type {
  StorageAccess,
  StorageChanges,
  StorageLevel,
  StorageSettings,
} from '../../main/file-center/infra/http/api.js';
import { changeAll, nameOf } from './changes.js';
import { FileCenterError } from './file-center-error.js';

export { StorageDirectory };

/** The storages and their access, for the administrators: whatever they may see of the files. */
class StorageDirectory {
  readonly #database: DatabaseSync;

  constructor(database: DatabaseSync) {
    this.#database = database;
  }

  list(): readonly StorageSettings[] {
    const storages = this.#database.prepare('SELECT id, name FROM folder WHERE parent_id IS NULL')
      .all() as unknown as readonly { readonly id: string; readonly name: string }[];

    const levels = this.#database.prepare(`
      SELECT storage_id AS storageId, group_id AS groupId, level FROM storage_access
    `).all() as unknown as readonly {
      readonly storageId: string;
      readonly groupId: string;
      readonly level: StorageLevel;
    }[];

    return storages
      .map(({ id, name }) => ({
        id,
        name,
        access: Object.fromEntries(
          levels.filter(({ storageId }) => storageId === id).map(({ groupId, level }) => [groupId, level]),
        ),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
  }

  /** The id of the new storage. Without `access` nobody sees it yet. */
  create({ name, access = {} }: StorageChanges, owner: string): string {
    if (name === undefined) {
      throw new FileCenterError('invalid');
    }

    const id = randomUUID();

    changeAll(this.#database, () => {
      this.#database.prepare('INSERT INTO folder (id, storage_id, name, owner, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(id, id, this.#checkName(name, id), owner, new Date().toISOString());
      this.#setAccess(id, access);
    });

    return id;
  }

  update(id: string, { name, access }: StorageChanges): void {
    changeAll(this.#database, () => {
      if (this.#database.prepare('SELECT 1 FROM folder WHERE id = ? AND parent_id IS NULL').get(id) === undefined) {
        throw new FileCenterError('not-found');
      }

      if (name !== undefined) {
        this.#database.prepare('UPDATE folder SET name = ? WHERE id = ?').run(this.#checkName(name, id), id);
      }

      if (access !== undefined) {
        this.#setAccess(id, access);
      }
    });
  }

  #checkName(text: string, id: string): string {
    const name = nameOf(text);

    if (this.list().some((storage) => storage.id !== id && storage.name.toLowerCase() === name.toLowerCase())) {
      throw new FileCenterError('name-taken');
    }

    return name;
  }

  #setAccess(id: string, access: StorageAccess): void {
    const add = this.#database.prepare('INSERT INTO storage_access (storage_id, group_id, level) VALUES (?, ?, ?)');

    this.#database.prepare('DELETE FROM storage_access WHERE storage_id = ?').run(id);

    for (const [groupId, level] of Object.entries(access)) {
      if (level !== undefined) {
        add.run(id, groupId, level);
      }
    }
  }
}
