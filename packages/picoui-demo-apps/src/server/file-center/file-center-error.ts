import type { FileCenterFailure } from '../../main/file-center/infra/http/api.js';

export { FileCenterError };

/** A refused request: nothing of it was done. */
class FileCenterError extends Error {
  readonly failure: FileCenterFailure;

  constructor(failure: FileCenterFailure) {
    super(failure);
    this.failure = failure;
  }
}
