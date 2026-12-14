// -------------------------------------------------------------------
// The controller's helpers for signals and for values that may be promises.
// -------------------------------------------------------------------

export { combineSignals, whenSettled };

// Combine any number of (optional) signals into one. Returns undefined when none are
// present, the single signal when exactly one is, else an `AbortSignal.any` of all.
function combineSignals(
  ...signals: (AbortSignal | undefined)[]
): AbortSignal | undefined {
  const present = signals.filter((s): s is AbortSignal => s != null);
  if (present.length === 0) return undefined;
  if (present.length === 1) return present[0];
  return AbortSignal.any(present);
}

// Duck-typed rather than `instanceof Promise`: a validator may hand back a thenable from
// another realm or from a promise library, and both must take the async path.
function isPromiseLike<T>(value: T | PromiseLike<T>): value is PromiseLike<T> {
  return (
    typeof value === 'object'
    && value !== null
    && typeof (value as PromiseLike<T>).then === 'function'
  );
}

// Hands a value of the caller's (a validator's verdict, a confirmation's outcome) to
// `onValue`: at once, or when its promise fulfills. A rejection calls `onError` and is
// not swallowed: a synchronous throw propagates out of the click handler, so a rejection
// is rethrown from a fresh task, instead of an unhandled rejection nobody sees.
function whenSettled<T>(
  value: T | PromiseLike<T>,
  onValue: (value: T) => void,
  onError: () => void,
): void {
  if (!isPromiseLike(value)) {
    onValue(value);
    return;
  }

  Promise.resolve(value).then(onValue, (error: unknown) => {
    onError();
    queueMicrotask(() => {
      throw error;
    });
  });
}
