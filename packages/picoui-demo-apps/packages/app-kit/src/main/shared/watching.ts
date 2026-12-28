import type { Watch } from '../data/data-cache.js';

export type { Switch };
export { createKept, createSwitch };

type Reasons = readonly unknown[];

const isSame = (a: Reasons | undefined, b: Reasons) =>
  a !== undefined && a.length === b.length && a.every((each, index) => Object.is(each, b[index]));

/** A value that stays the same object until one of its reasons is another one. */
function createKept<T>(): (reasons: Reasons, make: () => T) => T {
  let kept: { readonly reasons: Reasons; readonly value: T } | undefined;

  return (reasons, make) => {
    if (kept === undefined || !isSame(kept.reasons, reasons)) {
      kept = { reasons, value: make() };
    }

    return kept.value;
  };
}

/** A watch in whose place another one may come: who follows it then follows that one. */
type Switch<T> = Watch<T> & {
  /** Follows the watch `make` gives, once one of the reasons is another one. */
  to(reasons: Reasons, make: () => Watch<T>): void;
};

function createSwitch<T>(first: Watch<T>): Switch<T> {
  const listeners = new Set<() => void>();
  let current = first;
  let given: Reasons | undefined;
  let end: (() => void) | undefined;

  const follow = () => {
    end?.();
    end = listeners.size === 0 ? undefined : current.subscribe(() => listeners.forEach((listener) => listener()));
  };

  return {
    state: () => current.state(),
    subscribe: (listener) => {
      listeners.add(listener);

      if (end === undefined) {
        follow();
      }

      return () => {
        listeners.delete(listener);

        if (listeners.size === 0) {
          follow();
        }
      };
    },
    to: (reasons, make) => {
      if (!isSame(given, reasons)) {
        given = reasons;
        current = make();
        follow();
      }
    },
  };
}
