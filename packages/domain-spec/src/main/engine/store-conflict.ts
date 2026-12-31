export { StoreConflict };

/**
 * What a store throws where it cannot end a transaction as if it ran alone: another one changed
 * what it read. Nothing of it is kept, and the engine runs it again.
 */
class StoreConflict extends Error {
  constructor(message = 'Another transaction changed what this one read.', options?: ErrorOptions) {
    super(message, options);
    this.name = 'StoreConflict';
  }
}
