// -------------------------------------------------------------------
// The queue between a form dialog and the caller's `for await`.
// -------------------------------------------------------------------

import type { FormAttempt, FormCloseAttempt } from '../../../api/dialogs/dialog.js';

export type { AnyFormAttempt, AttemptQueue };
export { createAttemptQueue };

// What a form's loop can get: a submit, or with `guardClose` a request to close.
type AnyFormAttempt = FormAttempt<string> | FormCloseAttempt;

// A minimal single-consumer async queue: form submits (and, with `guardClose`, requests to
// close) are pushed in; the caller's `for await` pulls them out. `end()` completes the
// iteration (on accept or cancel).
interface AttemptQueue {
  push(attempt: AnyFormAttempt): void;
  end(): void;
  // `onLeave`: the loop was left before the queue ended (`break`, `return`, an error thrown in it).
  iterator(onLeave: () => void): AsyncIterator<AnyFormAttempt>;
}

function createAttemptQueue(): AttemptQueue {
  const buffer: AnyFormAttempt[] = [];
  let waiting: ((result: IteratorResult<AnyFormAttempt>) => void) | null = null;
  let ended = false;

  // Hands a result to the pending `next()`, if there is one.
  const deliver = (result: IteratorResult<AnyFormAttempt>): boolean => {
    if (!waiting) return false;
    const resolve = waiting;
    waiting = null;
    resolve(result);
    return true;
  };

  return {
    push(attempt) {
      if (ended) return;
      if (!deliver({ value: attempt, done: false })) {
        buffer.push(attempt);
      }
    },
    end() {
      ended = true;
      deliver({ value: undefined, done: true });
    },
    iterator(onLeave) {
      return {
        next() {
          const next = buffer.shift();
          if (next) {
            return Promise.resolve({ value: next, done: false });
          }
          if (ended) {
            return Promise.resolve({ value: undefined, done: true });
          }
          return new Promise<IteratorResult<AnyFormAttempt>>((resolve) => {
            waiting = resolve;
          });
        },
        // What `for await` calls when its loop is left early.
        return() {
          if (!ended) onLeave();

          return Promise.resolve({ value: undefined, done: true });
        },
      };
    },
  };
}
