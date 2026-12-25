import type { DatabaseSync } from 'node:sqlite';

import { FileCenterError } from './file-center-error.js';

export { changeAll, nameOf };

const MAX_NAME_LENGTH = 200;

/** Runs a change as a whole: when it throws, nothing of it is done. */
function changeAll<T>(database: DatabaseSync, change: () => T): T {
  database.exec('BEGIN IMMEDIATE');

  try {
    const result = change();

    database.exec('COMMIT');

    return result;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

/** The name of a folder or a file, without spaces at its ends: no slash, and nothing that is not seen. */
function nameOf(text: string): string {
  const name = text.trim();

  if (name === '' || name.length > MAX_NAME_LENGTH || /[/\\\p{Cc}]/u.test(name)) {
    throw new FileCenterError('invalid');
  }

  return name;
}
