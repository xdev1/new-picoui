import type { AppFiles } from '../../../src/main/apps.js';
import type { EntryKind, FileRecord, FilesPort, Folder, MountsPort } from '../ports.js';

export { filesOf, mountsOf };

/** A tenant's own storage in the page's memory. */
type TenantFiles = {
  folders: Folder[];
  files: FileRecord[];
  /** The contents of the files the tenant starts with, by the file's id; any other file's is the shell's. */
  firstContents: Map<string, Blob>;
  /** The ids of each user's favorites, by the user's id. */
  favorites: Map<string, Set<string>>;
};

/** A made-up colleague, who uploaded some of the first files. */
const colleague = { name: 'Priya Nair' } as const;

const DAY = 24 * 60 * 60 * 1000;

/** Every tenant's storage in the page's memory, by the tenant's id: gone with the page. */
const tenants = new Map<string, TenantFiles>();

/** A small picture as an SVG: a sheet with a few lines. */
const pictureOf = (color: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100"><rect width="160" height="100" fill="${color}"/>`
  + '<path d="M20 30h120M20 50h90M20 70h60" stroke="white" stroke-width="6" stroke-linecap="round"/></svg>';

/** What a tenant starts with: a few folders and small files, some of the first user's who opens them. */
function firstFiles(user: { name: string }): TenantFiles {
  const firstContents = new Map<string, Blob>();

  const file = (
    id: string,
    folder: string | null,
    uploader: { name: string },
    name: string,
    type: string,
    text: string,
    days: number,
    deleted = false,
  ): FileRecord => {
    const content = new Blob([text], { type });
    const time = new Date(Date.now() - days * DAY).toISOString();

    firstContents.set(id, content);

    return {
      id,
      folder,
      name,
      size: content.size,
      type,
      uploaded_at: time,
      deleted_at: deleted ? time : null,
      uploader,
    };
  };

  const files = [
    file('f1', 'contracts', user, 'Supplier agreement.txt', 'text/plain', 'A made-up agreement.\n'.repeat(40), 0.1),
    file('f2', 'contracts', colleague, 'Terms.md', 'text/markdown', '# Terms\n\nNet 30 days.\n', 2),
    file('f3', 'design', colleague, 'Cover blue.svg', 'image/svg+xml', pictureOf('#3b6fd4'), 1),
    file('f4', 'design', user, 'Cover green.svg', 'image/svg+xml', pictureOf('#2f9e6b'), 4),
    file('f5', 'reports', user, 'Sales 2026.csv', 'text/csv', 'Quarter,Sales\nQ1,120\nQ2,135\nQ3,128\nQ4,151\n', 6),
    file('f6', null, colleague, 'Read me first.txt', 'text/plain', 'Welcome to the workspace\'s files.\n', 10),
    file('f7', null, user, 'Old draft.txt', 'text/plain', 'No longer needed.\n', 15, true),
  ];

  return {
    folders: [
      { id: 'contracts', parent: null, name: 'Contracts', deleted_at: null },
      { id: 'marketing', parent: null, name: 'Marketing', deleted_at: null },
      { id: 'design', parent: 'marketing', name: 'Design', deleted_at: null },
      { id: 'reports', parent: null, name: 'Reports', deleted_at: null },
    ],
    files,
    firstContents,
    favorites: new Map(),
  };
}

function filesOf(tenantId: string, user: { id: string; name: string }, contents: AppFiles): FilesPort {
  const own = tenants.getOrInsertComputed(tenantId, () => firstFiles(user));
  const favorites = own.favorites.getOrInsertComputed(user.id, () => new Set(['contracts', 'f5']));

  const live = () => own.files.filter((file) => file.deleted_at === null);

  /** Changes the entry of the id; one that is gone is refused. */
  const change = (kind: EntryKind, id: string, changes: Partial<Folder> & Partial<FileRecord>) => {
    const rows: { id: string }[] = kind === 'folder' ? own.folders : own.files;
    const index = rows.findIndex((row) => row.id === id);

    if (index === -1) {
      throw new Error(kind === 'folder' ? 'This folder is gone.' : 'This file is gone.');
    }

    rows[index] = { ...rows[index], ...changes } as { id: string };
  };

  const forget = (ids: readonly string[]) => {
    for (const users of own.favorites.values()) {
      for (const id of ids) {
        users.delete(id);
      }
    }
  };

  const port: FilesPort = {
    async folders() {
      return own.folders.toSorted((a, b) => a.name.localeCompare(b.name));
    },

    async favorites() {
      return [...favorites];
    },

    async filesIn(folder) {
      return live().filter((file) => file.folder === folder);
    },

    async recentFiles(count) {
      return live().toSorted((a, b) => b.uploaded_at.localeCompare(a.uploaded_at)).slice(0, count);
    },

    async filesOf(ids) {
      return live().filter(({ id }) => ids.includes(id));
    },

    async deletedFiles() {
      return own.files.filter((file) => file.deleted_at !== null);
    },

    async sizes() {
      return live().map(({ size, type }) => ({ size, type }));
    },

    async addFile(folder, file) {
      const id = crypto.randomUUID();

      await contents.upload(id, file);

      own.files.push({
        id,
        folder,
        name: file.name,
        size: file.size,
        type: file.type,
        uploaded_at: new Date().toISOString(),
        deleted_at: null,
        uploader: { name: user.name },
      });

      return id;
    },

    async contentOf(id) {
      return own.firstContents.get(id) ?? (await contents.download(id));
    },

    async removeFiles(ids) {
      await contents.remove(ids.filter((id) => !own.firstContents.has(id)));

      own.files = own.files.filter(({ id }) => !ids.includes(id));
      forget(ids);
    },

    async removeFolder(_id, subtree) {
      await port.removeFiles(
        own.files.filter(({ folder }) => folder !== null && subtree.includes(folder)).map(({ id }) => id),
      );

      own.folders = own.folders.filter(({ id }) => !subtree.includes(id));
      forget(subtree);
    },

    async addFolder(parent, name) {
      own.folders.push({ id: crypto.randomUUID(), parent, name, deleted_at: null });
    },

    async rename(kind, id, name) {
      change(kind, id, { name });
    },

    async move(kind, id, folder) {
      change(kind, id, kind === 'folder' ? { parent: folder } : { folder });
    },

    async setDeleted(kind, id, deleted, toTop) {
      const lost = toTop ? (kind === 'folder' ? { parent: null } : { folder: null }) : {};

      change(kind, id, { deleted_at: deleted ? new Date().toISOString() : null, ...lost });
    },

    async setFavorite(_kind, id, favorite) {
      if (favorite) {
        favorites.add(id);
      } else {
        favorites.delete(id);
      }
    },
  };

  return port;
}

/** No mount points in the page's memory: a storage outside the workspace needs a server. */
function mountsOf(): MountsPort {
  const refuse = async (): Promise<never> => {
    throw new Error('This demo has no server, so no mount points: only the workspace\'s own storage.');
  };

  return {
    async list() {
      return [];
    },

    save: refuse,
    remove: refuse,
    ask: refuse,
  };
}
