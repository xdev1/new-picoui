import { randomUUID } from 'node:crypto';
import { open, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import type { MediaFile } from '../../main/file-center/domain/index.js';
import { PIECE_SIZE } from '../../main/file-center/infra/http/api.js';
import { changeAll, nameOf } from './changes.js';
import { FileCenterError } from './file-center-error.js';
import type { FileLibrary } from './file-library.js';

export type { NewUpload, UploadsContext };
export { contentPathOf, removeContents, removeUploadsOf, Uploads };

const MAX_AGE = 24 * 60 * 60 * 1000;

type NewUpload = { readonly folderId: string; readonly name: string; readonly size: number };

type UploadsContext = {
  readonly database: DatabaseSync;
  /** Where the contents are: a file each, named by the id of its file or its upload. */
  readonly folder: string;
  readonly user: { readonly id: string; readonly name: string };
  readonly library: FileLibrary;
};

type UploadRow = NewUpload & { readonly id: string };

/**
 * The files a user is uploading: each arrives in pieces, and is in its folder only once it is committed. The access is
 * checked at the start, with each piece and at the end.
 */
class Uploads {
  readonly #context: UploadsContext;

  constructor(context: UploadsContext) {
    this.#context = context;
  }

  /** The id of the upload, later the file's. */
  async start({ folderId, name, size }: NewUpload): Promise<string> {
    const { database, folder, user, library } = this.#context;
    const id = randomUUID();

    if (!Number.isSafeInteger(size) || size < 0) {
      throw new FileCenterError('invalid');
    }

    library.checkTarget(folderId);

    const checkedName = nameOf(name);

    await this.#removeOld();
    await writeFile(contentPathOf(folder, id), '', { flag: 'wx', mode: 0o600 });

    database.prepare(`
      INSERT INTO upload (id, user_id, folder_id, name, size, started_at) VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, user.id, folderId, checkedName, size, new Date().toISOString());

    return id;
  }

  /** The pieces come in their order; one that is sent again replaces itself. */
  async write(id: string, offset: number, piece: Uint8Array): Promise<void> {
    const { folder, library } = this.#context;
    const { folderId, size } = this.#find(id);
    const path = contentPathOf(folder, id);

    library.checkTarget(folderId);

    if (
      !Number.isSafeInteger(offset) || offset < 0 || offset > (await stat(path)).size
      || piece.length > PIECE_SIZE || offset + piece.length > size
    ) {
      throw new FileCenterError('invalid');
    }

    await using file = await open(path, 'r+');

    // Not a single `write()`, which may write only a part.
    for (let written = 0; written < piece.length;) {
      written += (await file.write(piece, written, piece.length - written, offset + written)).bytesWritten;
    }
  }

  /** Puts the uploads into their folders, all or none; the files they are now. */
  async commit(ids: readonly string[]): Promise<readonly MediaFile[]> {
    const { database, folder, user, library } = this.#context;

    for (const id of ids) {
      if ((await stat(contentPathOf(folder, this.#find(id).id))).size !== this.#find(id).size) {
        throw new FileCenterError('incomplete');
      }
    }

    return changeAll(database, () => {
      for (const { id, folderId, name, size } of ids.map((each) => this.#find(each))) {
        library.checkTarget(folderId);
        database.prepare('DELETE FROM upload WHERE id = ?').run(id);
        database.prepare(`
          INSERT INTO file (id, folder_id, name, size, owner, modified_at) VALUES (?, ?, ?, ?, ?, ?)
        `).run(id, folderId, name, size, user.name, new Date().toISOString());
      }

      return ids.map((id) => library.findFile(id));
    });
  }

  async discard(id: string): Promise<void> {
    const { database, folder } = this.#context;

    this.#find(id);
    database.prepare('DELETE FROM upload WHERE id = ?').run(id);
    await removeContents(folder, [id]);
  }

  // Of any user: a page that was closed discards nothing.
  async #removeOld(): Promise<void> {
    const { database, folder } = this.#context;
    const rows = database.prepare('DELETE FROM upload WHERE started_at < ? RETURNING id')
      .all(new Date(Date.now() - MAX_AGE).toISOString()) as unknown as readonly { readonly id: string }[];

    await removeContents(folder, rows.map(({ id }) => id));
  }

  // Only the user's own.
  #find(id: string): UploadRow {
    const { database, user } = this.#context;
    const row = database.prepare(
      'SELECT id, folder_id AS folderId, name, size FROM upload WHERE id = ? AND user_id = ?',
    )
      .get(id, user.id) as UploadRow | undefined;

    if (row === undefined) {
      throw new FileCenterError('not-found');
    }

    return row;
  }
}

/** The ids are the server's own, so no part of a request gets into the path unchecked. */
const contentPathOf = (folder: string, id: string) => join(folder, id);

const removeContents = async (folder: string, ids: readonly string[]): Promise<void> => {
  await Promise.all(ids.map((id) => rm(contentPathOf(folder, id), { force: true })));
};

/** Ends all uploads of a user; their contents go with those of the old ones. */
const removeUploadsOf = (userId: string, database: DatabaseSync): void => {
  database.prepare('UPDATE upload SET user_id = \'\', started_at = \'\' WHERE user_id = ?').run(userId);
};
