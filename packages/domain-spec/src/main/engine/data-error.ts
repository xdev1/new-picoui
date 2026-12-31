import type { Problem, WriteError } from '../api/index.js';
import { QueryError } from '../reading/check-condition.js';

export { DataError, invalid, ofEngine };

/** What a write is refused with inside a transaction; outside of it, it is the result's `error`. */
class DataError extends Error {
  readonly error: WriteError;

  constructor(error: WriteError) {
    const problems = error.kind === 'invalid' ? error.problems.map(({ field, code }) => `${field} ${code}`.trim()) : [];

    super([error.kind, problems.join(', ')].filter(Boolean).join(': '));
    this.name = 'DataError';
    this.error = error;
  }
}

/** Throws the problems, if there are any. */
function invalid(problems: readonly Problem[]): void {
  if (problems.length > 0) {
    throw new DataError({ kind: 'invalid', problems });
  }
}

/**
 * Runs the engine's own code (a rule, a provider, an answer of the access). A wrong query in it is
 * its mistake, not that of who asked: it is thrown as any other bug.
 */
function ofEngine<R>(what: string, run: () => R): R {
  const told = (error: unknown) =>
    error instanceof QueryError ? new Error(`${what}: ${error.message}`, { cause: error }) : error;

  try {
    const result = run();

    return result instanceof Promise
      ? result.catch((error: unknown) => {
        throw told(error);
      }) as R
      : result;
  } catch (error) {
    throw told(error);
  }
}
