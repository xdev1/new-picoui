export type { Mount, MountEntry, MountKind, MountOp, MountOptions, MountSettings };
export { locationOf, mountPlaceOf };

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

/** What a mount's storage is asked to do. */
type MountOp = 'list' | 'download' | 'upload' | 'mkdir' | 'move' | 'delete';

/** What an operation needs beside its path: `move`'s target, `upload`'s content. */
type MountOptions = { to?: string; body?: Blob };
