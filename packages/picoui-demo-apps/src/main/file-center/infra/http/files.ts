import type { FileCriteria, FileRepository, FileSortKey, MediaFile, Page, Paging, Sort } from '../../domain/index.js';
import { PIECE_SIZE } from './api.js';
import type { Client } from './client.js';
import { localDateTimeOf, startOfDay } from './times.js';

export { createFileRepository };

function createFileRepository(client: Client): FileRepository {
  const discard = (id: string) => {
    // What stays there goes after a day.
    client.send('DELETE', `/uploads/${id}`).catch(() => {});
  };

  return {
    async find(criteria, sort, paging, signal) {
      const { items, total } = await client.get<Page<MediaFile>>(`/files?${queryOf(criteria, sort, paging)}`, signal);

      return { items: items.map(fileOf), total };
    },

    counts: (signal) => client.get('/files/counts', signal),
    owners: (signal) => client.get('/files/owners', signal),

    // The server has no more of a file than the file itself.
    details: async () => undefined,
    content: async (id) => (await client.request(`/files/${id}/content`)).blob(),

    async upload(folderId, file, onProgress, signal) {
      const { id } = await client.send<{ id: string }>('POST', '/uploads', {
        folderId,
        name: file.name,
        size: file.size,
      });

      try {
        // Also for an upload that was given up while it started.
        signal.throwIfAborted();

        for (let offset = 0; offset < file.size; offset += PIECE_SIZE) {
          const body = file.slice(offset, offset + PIECE_SIZE);

          await client.request(`/uploads/${id}?offset=${offset}`, { method: 'PUT', body, signal });
          onProgress((offset + body.size) / file.size);
        }
      } catch (error) {
        discard(id);
        throw error;
      }

      return id;
    },

    commit: async (ids) => (await client.send<readonly MediaFile[]>('POST', '/uploads/commit', { ids })).map(fileOf),
    discard: (ids) => ids.forEach(discard),
    rename: async (id, name) => fileOf(await client.send<MediaFile>('PATCH', `/files/${id}`, { name })),
    move: (ids, folderId) => client.send('POST', '/files/move', { ids, folderId }),
    delete: (ids) => client.send('POST', '/files/trash', { ids }),
    trash: async (signal) => (await client.get<readonly MediaFile[]>('/files/trash', signal)).map(fileOf),
    restore: (ids) => client.send('POST', '/files/restore', { ids }),
    purge: (ids) => client.send('POST', '/files/purge', { ids }),
    setFavorite: (ids, favorite) => client.send('POST', '/files/favorite', { ids, favorite }),
  };
}

const fileOf = (file: MediaFile): MediaFile => ({
  ...file,
  modified: localDateTimeOf(file.modified),
  ...(file.deletedAt === undefined ? {} : { deletedAt: localDateTimeOf(file.deletedAt) }),
});

function queryOf(
  { folderId, text = '', kinds = [], owners = [], modified: { from, to } = {}, favorite }: FileCriteria,
  sort: Sort<FileSortKey> | undefined,
  { offset, limit }: Paging,
): URLSearchParams {
  return new URLSearchParams([
    ...(folderId === undefined ? [] : [['folderId', folderId]]),
    ...(text === '' ? [] : [['text', text]]),
    ...kinds.map((kind) => ['kind', kind]),
    ...owners.map((owner) => ['owner', owner]),
    // The user's days: only the browser knows when they begin.
    ...(from === undefined ? [] : [['from', startOfDay(from)]]),
    ...(to === undefined ? [] : [['before', startOfDay(to, 1)]]),
    ...(favorite === undefined ? [] : [['favorite', '']]),
    ...(sort === undefined ? [] : [['sort', `${sort.key}:${sort.direction}`]]),
    ['offset', String(offset)],
    ['limit', String(limit)],
  ]);
}
