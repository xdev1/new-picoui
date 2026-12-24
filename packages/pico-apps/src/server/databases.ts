import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export { openDatabase };

/** An SQLite file, made with its folder where missing; only the server's own account may read the folder. */
function openDatabase(file: string): DatabaseSync {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });

  const database = new DatabaseSync(file, { timeout: 5000 });

  database.exec('PRAGMA journal_mode = WAL');

  return database;
}
