import type { FileRepository, FolderRepository } from '../../domain/index.js';
import type { Fetch } from './client.js';
import { createClient } from './client.js';
import { createFileRepository } from './files.js';
import { createFolderRepository } from './folders.js';

export type { StorageAccess, StorageChanges, StorageLevel, StorageSettings } from './api.js';
export { EVERYBODY } from './api.js';
export { createSettingsSavedFilters } from './saved-filters.js';
export type { StorageRepository } from './storages.js';
export { createStorageRepository } from './storages.js';
export { createHttpRepositories };

// The media library on its part of pico:apps' server (`src/server/file-center/`), as the signed-in user.
function createHttpRepositories(fetch: Fetch): { folders: FolderRepository; files: FileRepository } {
  const client = createClient(fetch);

  return { folders: createFolderRepository(client), files: createFileRepository(client) };
}
