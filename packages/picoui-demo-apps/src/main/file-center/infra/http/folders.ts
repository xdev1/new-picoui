import type { Folder, FolderRepository } from '../../domain/index.js';
import type { Client } from './client.js';
import { localDateTimeOf } from './times.js';

export { createFolderRepository };

function createFolderRepository(client: Client): FolderRepository {
  return {
    all: async (signal) => (await client.get<readonly Folder[]>('/folders', signal)).map(folderOf),
    create: async (parentId, name) => folderOf(await client.send<Folder>('POST', '/folders', { parentId, name })),
    rename: async (id, name) => folderOf(await client.send<Folder>('PATCH', `/folders/${id}`, { name })),
    move: (ids, parentId) => client.send('POST', '/folders/move', { ids, parentId }),
    delete: (ids) => client.send('POST', '/folders/trash', { ids }),
    trash: async (signal) => (await client.get<readonly Folder[]>('/folders/trash', signal)).map(folderOf),
    restore: (ids) => client.send('POST', '/folders/restore', { ids }),
    purge: (ids) => client.send('POST', '/folders/purge', { ids }),
    setFavorite: (ids, favorite) => client.send('POST', '/folders/favorite', { ids, favorite }),
  };
}

const folderOf = (folder: Folder): Folder => ({
  ...folder,
  created: localDateTimeOf(folder.created),
  ...(folder.deletedAt === undefined ? {} : { deletedAt: localDateTimeOf(folder.deletedAt) }),
});
