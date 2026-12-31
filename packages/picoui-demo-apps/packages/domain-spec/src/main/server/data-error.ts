import type { Problem, WriteError } from '../api/index.js';

export { DataError, invalid };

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
