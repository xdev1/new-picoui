import type { PostgresClient, PostgresPool } from '../api/index.js';
import { StoreConflict } from '../engine/store-conflict.js';

export type { Ask };
export { inTransaction };

/** One statement; its rows. */
type Ask = (text: string, values?: unknown[]) => Promise<readonly unknown[]>;

// The database could not order two transactions one after the other, or two waited for each other.
const conflictCodes: readonly unknown[] = ['40001', '40P01'];

const isConflict = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error && conflictCodes.includes(error.code);

/**
 * Runs a function in a transaction on a connection of its own: kept at its end, or nothing of it
 * where the function or a statement failed, also one whose error the function caught.
 */
async function inTransaction<R>(pool: PostgresPool, mode: string, run: (ask: Ask) => Promise<R>): Promise<R> {
  const client = await pool.connect();
  const session = new Session(client);
  let isBroken = false;
  // A connection that is lost between two statements: the next one fails.
  const onError = () => {
    isBroken = true;
  };

  client.on('error', onError);

  try {
    await session.ask(`begin ${mode}`);

    const value = await run(session.ask).finally(session.end);

    session.check();
    await session.finish('commit');

    return value;
  } catch (error) {
    await session.end();
    await session.finish('rollback').catch(onError);

    // What failed first: the statements after it only say that the transaction is over.
    throw session.failure ?? error;
  } finally {
    client.off('error', onError);
    client.release(isBroken);
  }
}

/** The statements of one transaction, one after the other, however they are asked. */
class Session {
  readonly #client: PostgresClient;
  #last: Promise<unknown> = Promise.resolve();
  #hasEnded = false;
  #failure: Error | undefined;

  constructor(client: PostgresClient) {
    this.#client = client;
  }

  /** The error of the first statement that failed. */
  get failure(): Error | undefined {
    return this.#failure;
  }

  readonly ask: Ask = (text, values) => {
    const result = this.#last.then(() => {
      if (this.#hasEnded) {
        throw new Error('The transaction is over: its rows are asked for and changed within its function.');
      }

      return this.#run(text, values);
    });

    this.#last = result.catch(() => {});

    return result;
  };

  /** Takes no more statements, and waits for the one that runs. */
  readonly end = async (): Promise<void> => {
    this.#hasEnded = true;
    await this.#last;
  };

  check(): void {
    if (this.#failure !== undefined) {
      throw this.#failure;
    }
  }

  async finish(how: 'commit' | 'rollback'): Promise<void> {
    await this.#run(how);
  }

  async #run(text: string, values?: unknown[]): Promise<readonly unknown[]> {
    try {
      return (await this.#client.query(text, values)).rows;
    } catch (error) {
      const failure = isConflict(error)
        ? new StoreConflict(undefined, { cause: error })
        : error instanceof Error
        ? error
        : new Error('The database refused a statement.', { cause: error });

      this.#failure ??= failure;

      throw failure;
    }
  }
}
