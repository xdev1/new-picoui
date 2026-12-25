import type { AppHost } from '../../src/main/apps.js';

export type { Mount, MountEntry, MountKind, MountSettings };
export { askMount, deleteMount, loadMounts, locationOf, mountPlaceOf, saveMount };

/** A mount point: a storage outside the workspace's own, a top folder of the app. A row of `files_mounts`. */
type Mount = {
  id: string;
  name: string;
  kind: MountKind;
  /** The storage's address: a WebDAV folder's URL, or the name of a folder of Supabase Storage. */
  url: string;
  /** Who it signs in to its storage as; `''`: nobody. */
  username: string;
};

/** What a mount point's storage is: a WebDAV server, or a folder of the instance's Supabase Storage. */
type MountKind = 'webdav' | 'supabase';

/** What an administrator sets of a mount point; `password` null keeps the one there is. */
type MountSettings = {
  name: string;
  kind: MountKind;
  url: string;
  username: string;
  password: string | null;
};

/** An entry of a mount's folder, as its storage lists it. */
type MountEntry = {
  name: string;
  kind: 'folder' | 'file';
  size: number;
  type: string;
  /** When it was changed last, an ISO text; `''`: not known. */
  modified: string;
};

const LOCATION_PREFIX = 'm:';

/** A place in a mount as one text, the id of its node and of its row: `m:<mount id>:<path>`, the path from `/`. */
function locationOf(mountId: string, path: string): string {
  return `${LOCATION_PREFIX}${mountId}:${path}`;
}

/** The mount and the path of such a text; `null` for any other (a folder of the workspace's own). */
function mountPlaceOf(location: string): { mountId: string; path: string } | null {
  if (!location.startsWith(LOCATION_PREFIX)) {
    return null;
  }

  const at = location.indexOf(':', LOCATION_PREFIX.length);

  return { mountId: location.slice(LOCATION_PREFIX.length, at), path: location.slice(at + 1) };
}

async function loadMounts(host: AppHost): Promise<Mount[]> {
  const { data, error } = await host.supabase
    .from('files_mounts')
    .select('id, name, kind, url, username')
    .eq('tenant_id', host.tenant.id)
    .order('name');

  if (error) {
    throw new Error(error.message);
  }

  return data as Mount[];
}

/** Makes a mount point (`mountId` null) or changes one. */
async function saveMount(host: AppHost, mountId: string | null, settings: MountSettings): Promise<void> {
  const { error } = await host.supabase.rpc('files_save_mount', {
    tenant: host.tenant.id,
    mount: mountId,
    ...settings,
  });

  if (error) {
    // 23505: Postgres' unique violation.
    throw new Error(error.code === '23505' ? `A mount point "${settings.name}" exists already.` : error.message);
  }
}

/** Takes a mount point away; what its storage has stays there. */
async function deleteMount(host: AppHost, mountId: string): Promise<void> {
  const { error } = await host.supabase.from('files_mounts').delete().eq('id', mountId);

  if (error) {
    throw new Error(error.message);
  }
}

type MountOp = 'list' | 'download' | 'upload' | 'mkdir' | 'move' | 'delete';

type MountOptions = { to?: string; body?: Blob };

/**
 * Asks a mount's storage: `list` gives the folder's entries, `download` the file's content, `upload` stores `body`
 * as the file, `mkdir`, `move` (to the path `to`) and `delete` change it. The paths start at `/`, the mount's top.
 */
function askMount(
  host: AppHost,
  mount: Mount,
  op: MountOp,
  path: string,
  options: MountOptions = {},
): Promise<unknown> {
  return mount.kind === 'supabase'
    ? askStorage(host, mount, op, path, options)
    : askGateway(host, mount.id, op, path, options);
}

/** The gateway speaks to a storage the browser does not reach (WebDAV). */
async function askGateway(
  host: AppHost,
  mountId: string,
  op: MountOp,
  path: string,
  options: MountOptions,
): Promise<unknown> {
  const query = new URLSearchParams({ mount: mountId, op, path, ...(options.to ? { to: options.to } : {}) });

  const { data, error } = await host.supabase.functions.invoke(`files-gateway?${query}`, {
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
  host: AppHost,
  mount: Mount,
  op: MountOp,
  path: string,
  options: MountOptions,
): Promise<unknown> {
  const bucket = host.supabase.storage.from(STORAGE_BUCKET);
  const nameOf = (place: string) =>
    [host.tenant.id, mount.url, ...place.split('/').filter(Boolean).map(storageNameOf)].join('/');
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
