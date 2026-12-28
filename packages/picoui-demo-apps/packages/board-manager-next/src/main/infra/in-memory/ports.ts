import type { DataProvider, FileStore, SavedFilterStore } from 'app-kit';
import { inMemoryFiles, inMemoryProvider, localSavedFilters } from 'app-kit';

import { domain } from '../../domain/domain.js';
import { CURRENT_USER, records } from './seed/records.js';
import { colleaguesFilters } from './seed/saved-filters.js';

export { createPorts };

type Ports = { data: DataProvider; files: FileStore; savedFilters: SavedFilterStore };

/** The app's ports on adapters in memory, with its first records; the saved filters are the browser's. */
function createPorts(): Ports {
  const seed = records();

  return {
    data: inMemoryProvider(domain, { delay: 150, seed }),
    files: inMemoryFiles({ user: CURRENT_USER, delay: 1200 }),
    savedFilters: localSavedFilters('board-manager-next:saved-filters', colleaguesFilters(seed)),
  };
}
