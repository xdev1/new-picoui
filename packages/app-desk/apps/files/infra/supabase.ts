import type { SupabaseClient } from '@supabase/supabase-js';

import type { AppFiles } from '../../../src/main/apps.js';
import type { Mount, MountEntry, MountOp, MountOptions } from '../mounts.js';
import type { EntryKind, FileRecord, FilesPort, Folder, MountsPort } from '../ports.js';

export { filesOf, mountsOf };

const FILE_COLUMNS = 'id, folder, name, size, type, uploaded_at, deleted_at, uploader:profiles (name)';

/** The rows of an answer of the database; a failed one throws. */
function rowsOf<Row>(answer: { data: Row | null; error: { message: string } | null }): Row {
  if (answer.error || answer.data === null) {
    throw new Error(answer.error?.message ?? 'No answer.');
  }

  return answer.data;
}

function fileRowsOf(answer: { data: unknown; error: { message: string } | null }): FileRecord[] {
  return rowsOf(answer) as FileRecord[];
}

/**
 * The tables `files_folders`, `files_files` and `files_favorites`: their row-level rules give the folders and
 * files to who may use the app in the tenant, and the favorites only to their user. A file's content is the
 * shell's (`contents`), under its row's id.
 */
function filesOf(client: SupabaseClient, tenantId: string, contents: AppFiles): FilesPort {
  const files = () => client.from('files_files');
  const folders = () => client.from('files_folders');
  const tableOf = (kind: EntryKind) => (kind === 'folder' ? folders() : files());
  const selected = () => files().select(FILE_COLUMNS).eq('tenant_id', tenantId);

  return {
    async folders() {
      return rowsOf(
        await folders().select('id, parent, name, deleted_at').eq('tenant_id', tenantId).order('name'),
      ) as Folder[];
    },

    async favorites() {
      const rows = rowsOf(await client.from('files_favorites').select('file, folder').eq('tenant_id', tenantId));

      return rows.map(({ file, folder }) => (file ?? folder) as string);
    },

    async filesIn(folder) {
      const query = selected().is('deleted_at', null);

      return fileRowsOf(await (folder ? query.eq('folder', folder) : query.is('folder', null)));
    },

    async recentFiles(count) {
      return fileRowsOf(
        await selected().is('deleted_at', null).order('uploaded_at', { ascending: false }).limit(count),
      );
    },

    async filesOf(ids) {
      return fileRowsOf(await selected().is('deleted_at', null).in('id', ids));
    },

    async deletedFiles() {
      return fileRowsOf(await selected().not('deleted_at', 'is', null));
    },

    async sizes() {
      return rowsOf(
        await files().select('size, type').eq('tenant_id', tenantId).is('deleted_at', null),
      ) as { size: number; type: string }[];
    },

    // The file's row first, its content under the row's id.
    async addFile(folder, file) {
      const [row] = rowsOf(
        await files()
          .insert({ tenant_id: tenantId, folder, name: file.name, size: file.size, type: file.type })
          .select('id'),
      );

      if (!row) {
        throw new Error('The file could not be added.');
      }

      try {
        await contents.upload(row.id, file);
      } catch (error) {
        // No row without its content.
        await files().delete().eq('id', row.id);

        throw error;
      }

      return row.id as string;
    },

    contentOf(id) {
      return contents.download(id);
    },

    // The contents first, then the rows.
    async removeFiles(ids) {
      await contents.remove([...ids]);
      rowsOf(await files().delete().in('id', ids).select('id'));
    },

    // The rows say which contents there are, and a folder's rows go with it.
    async removeFolder(id, subtree) {
      const inside = rowsOf(await files().select('id').in('folder', subtree));

      await contents.remove(inside.map((file) => file.id as string));
      rowsOf(await folders().delete().eq('id', id).select('id'));
    },

    async addFolder(parent, name) {
      rowsOf(await folders().insert({ tenant_id: tenantId, parent, name }).select('id'));
    },

    async rename(kind, id, name) {
      rowsOf(await tableOf(kind).update({ name }).eq('id', id).select('id'));
    },

    async move(kind, id, folder) {
      const change = kind === 'folder' ? { parent: folder } : { folder };

      rowsOf(await tableOf(kind).update(change).eq('id', id).select('id'));
    },

    async setDeleted(kind, id, deleted, toTop) {
      const lost = toTop ? (kind === 'folder' ? { parent: null } : { folder: null }) : {};
      const time = deleted ? new Date().toISOString() : null;

      rowsOf(await tableOf(kind).update({ deleted_at: time, ...lost }).eq('id', id).select('id'));
    },

    async setFavorite(kind, id, favorite) {
      const table = client.from('files_favorites');

      rowsOf(
        favorite
          ? await table.insert({ tenant_id: tenantId, [kind]: id }).select('id')
          : await table.delete().eq(kind, id).select('id'),
      );
    },
  };
}

/**
 * The table `files_mounts` (written by `files_save_mount()`, which keeps the password where no user reads it),
 * and the two ways to a mount's storage: the gateway, and Supabase Storage itself.
 */
function mountsOf(client: SupabaseClient, tenantId: string): MountsPort {
  return {
    async list() {
      const { data, error } = await client
        .from('files_mounts')
        .select('id, name, kind, url, username')
        .eq('tenant_id', tenantId)
        .order('name');

      if (error) {
        throw new Error(error.message);
      }

      return data as Mount[];
    },

    async save(id, settings) {
      const { error } = await client.rpc('files_save_mount', { tenant: tenantId, mount: id, ...settings });

      if (error) {
        // 23505: Postgres' unique violation.
        throw new Error(error.code === '23505' ? `A mount point "${settings.name}" exists already.` : error.message);
      }
    },

    async remove(id) {
      const { error } = await client.from('files_mounts').delete().eq('id', id);

      if (error) {
        throw new Error(error.message);
      }
    },

    ask(mount, op, path, options = {}) {
      return mount.kind === 'supabase'
        ? askStorage(client, tenantId, mount, op, path, options)
        : askGateway(client, mount.id, op, path, options);
    },
  };
}

/** The gateway speaks to a storage the browser does not reach (WebDAV). */
async function askGateway(
  client: SupabaseClient,
  mountId: string,
  op: MountOp,
  path: string,
  options: MountOptions,
): Promise<unknown> {
  const query = new URLSearchParams({ mount: mountId, op, path, ...(options.to ? { to: options.to } : {}) });

  const { data, error } = await client.functions.invoke(`files-gateway?${query}`, {
    method: 'POST',
    ...(options.body ? { body: options.body } : {}),
  });

  if (error) {
    // The gateway's own message, where it answered with one.
    const answer: { message?: string } | undefined = await error.context?.json?.().catch(() => undefined);

    throw new Error(answer?.message ?? 'The mount point cannot be reached.');
  }

  return data;
}

/** The bucket of the mounts that are folders of Supabase Storage: `<tenant id>/<the mount's folder>/<path>`. */
const STORAGE_BUCKET = 'files-mounts';

/** The object that keeps a folder without files: Supabase Storage has no folders, only names with `/`. */
const FOLDER_KEEPER = '.emptyFolderPlaceholder';

/** How many objects one request lists. */
const LIST_SIZE = 1000;

/** A folder of Supabase Storage, which the browser asks itself: its rules are the database's. */
async function askStorage(
  client: SupabaseClient,
  tenantId: string,
  mount: Mount,
  op: MountOp,
  path: string,
  options: MountOptions,
): Promise<unknown> {
  const bucket = client.storage.from(STORAGE_BUCKET);
  const nameOf = (place: string) =>
    [tenantId, mount.url, ...place.split('/').filter(Boolean).map(storageNameOf)].join('/');
  const done = <Data>({ data, error }: { data: Data; error: { message: string } | null }) => {
    if (error) {
      throw new Error(error.message);
    }

    return data as NonNullable<Data>;
  };

  /** The names of every object below a folder, however deep. */
  const objectsBelow = async (folder: string): Promise<string[]> => {
    const names: string[] = [];

    for (const entry of done(await bucket.list(folder, { limit: LIST_SIZE }))) {
      // A folder has no id.
      names.push(...(entry.id === null ? await objectsBelow(`${folder}/${entry.name}`) : [`${folder}/${entry.name}`]));
    }

    return names;
  };

  const name = nameOf(path);

  switch (op) {
    case 'list': {
      const entries = done(await bucket.list(name, { limit: LIST_SIZE, sortBy: { column: 'name', order: 'asc' } }));

      return entries
        .filter((entry) => entry.name !== FOLDER_KEEPER)
        .map((entry): MountEntry => ({
          name: nameInStorage(entry.name),
          kind: entry.id === null ? 'folder' : 'file',
          size: Number(entry.metadata?.size ?? 0),
          type: String(entry.metadata?.mimetype ?? ''),
          modified: entry.updated_at ?? '',
        }));
    }

    case 'download':
      return done(await bucket.download(name));

    case 'upload': {
      const body = options.body ?? new Blob([]);

      return done(await bucket.upload(name, body, { contentType: body.type || 'application/octet-stream' }));
    }

    case 'mkdir':
      return done(await bucket.upload(`${name}/${FOLDER_KEEPER}`, new Blob([])));

    case 'move': {
      const target = nameOf(options.to ?? path);
      const inside = await objectsBelow(name);

      // No object below it: a file.
      if (inside.length === 0) {
        return done(await bucket.move(name, target));
      }

      for (const object of inside) {
        done(await bucket.move(object, target + object.slice(name.length)));
      }

      return null;
    }

    case 'delete': {
      const inside = await objectsBelow(name);

      return done(await bucket.remove(inside.length === 0 ? [name] : inside));
    }
  }
}

/**
 * A file's or folder's name as a part of an object's name: Supabase Storage takes only ASCII letters, digits and
 * a few signs, so any other character is written as its UTF-8 bytes, each `$` and two hex digits (`ä`: `$C3$A4`).
 */
function storageNameOf(name: string): string {
  return encodeURIComponent(name).replaceAll('~', '%7E').replaceAll('%', '$');
}

/** The name such a part stands for; one that is no such part (put there by another program) as it is. */
function nameInStorage(part: string): string {
  try {
    return decodeURIComponent(part.replaceAll('%', '%25').replaceAll('$', '%'));
  } catch {
    return part;
  }
}
