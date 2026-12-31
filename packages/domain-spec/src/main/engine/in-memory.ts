import type { AnyEntity, Engine, EntityMap, FilterDefinition, SeedRecord, Seeds } from '../api/index.js';
import type { Backend } from './connect.js';
import { backendOf } from './connect.js';
import { memoryFiles, memoryStore } from './memory-store.js';

export { inMemory, seed };

/** The records an entity starts with. */
function seed<E extends AnyEntity>({ name: entity }: E, records: readonly SeedRecord<E>[]): Seeds {
  return Object.freeze({ entity, records });
}

/**
 * Runs an engine in memory, for demos and tests: what is changed stays until the page is left.
 *
 * ```ts
 * const backend = inMemory(engine, { seed: [seed(board, [{ id: 'b1', name: 'Supervisory board' }])] });
 * const data = backend.dataFor(user);
 * ```
 */
function inMemory<M extends EntityMap, X extends FilterDefinition, A extends string, U>(
  engine: Engine<M, X, A, U>,
  { seed: seeds = [] }: { seed?: readonly Seeds[] } = {},
): Backend<M, X, A, U> {
  return backendOf(engine, { store: memoryStore(engine.domain.model), files: memoryFiles() }, seeds);
}
