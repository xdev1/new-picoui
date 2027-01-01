import type { PostgresPool } from '../api/index.js';

export { inTurn };

// The last one of each kind that waits or runs, by the pool whose connections they need.
const turns = new WeakMap<PostgresPool, Map<string, Promise<unknown>>>();

/**
 * Runs a function once those before it with the same key are done. Here they wait without a
 * connection: waiting in the database, those of one busy tenant would take the whole pool.
 */
async function inTurn<R>(pool: PostgresPool, key: string, run: () => Promise<R>): Promise<R> {
  const last = turns.getOrInsertComputed(pool, () => new Map<string, Promise<unknown>>());
  const result = (last.get(key) ?? Promise.resolve()).then(run);
  const settled = result.catch(() => {});

  last.set(key, settled);

  try {
    return await result;
  } finally {
    if (last.get(key) === settled) {
      last.delete(key);
    }
  }
}
