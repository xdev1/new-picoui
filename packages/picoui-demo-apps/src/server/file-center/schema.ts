import type { DatabaseSync } from 'node:sqlite';

export { setUpTables };

// A storage is a folder without a parent. Each folder names its storage, whose access counts for everything in it.
// `level` of a group (its id, or `everybody`). The names of the owners are as they were: a file outlives its owner.
// Times are UTC, as `Date.toISOString()` gives them.
const setUpTables = (database: DatabaseSync): void =>
  database.exec(`
    CREATE TABLE IF NOT EXISTS folder (
      id TEXT PRIMARY KEY,
      storage_id TEXT NOT NULL,
      parent_id TEXT REFERENCES folder (id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      owner TEXT NOT NULL,
      created_at TEXT NOT NULL,
      deleted_at TEXT
    ) STRICT;

    CREATE INDEX IF NOT EXISTS folder_storage ON folder (storage_id);
    CREATE INDEX IF NOT EXISTS folder_parent ON folder (parent_id);

    CREATE TABLE IF NOT EXISTS storage_access (
      storage_id TEXT NOT NULL REFERENCES folder (id) ON DELETE CASCADE,
      group_id TEXT NOT NULL,
      level TEXT NOT NULL CHECK (level IN ('view', 'edit')),
      PRIMARY KEY (storage_id, group_id)
    ) STRICT;

    CREATE TABLE IF NOT EXISTS file (
      id TEXT PRIMARY KEY,
      folder_id TEXT NOT NULL REFERENCES folder (id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      size INTEGER NOT NULL,
      owner TEXT NOT NULL,
      modified_at TEXT NOT NULL,
      deleted_at TEXT
    ) STRICT;

    CREATE INDEX IF NOT EXISTS file_folder ON file (folder_id);

    CREATE TABLE IF NOT EXISTS upload (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      folder_id TEXT NOT NULL REFERENCES folder (id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      size INTEGER NOT NULL,
      started_at TEXT NOT NULL
    ) STRICT;

    CREATE TABLE IF NOT EXISTS folder_favorite (
      user_id TEXT NOT NULL,
      folder_id TEXT NOT NULL REFERENCES folder (id) ON DELETE CASCADE,
      PRIMARY KEY (user_id, folder_id)
    ) STRICT;

    CREATE TABLE IF NOT EXISTS file_favorite (
      user_id TEXT NOT NULL,
      file_id TEXT NOT NULL REFERENCES file (id) ON DELETE CASCADE,
      PRIMARY KEY (user_id, file_id)
    ) STRICT;
  `);
