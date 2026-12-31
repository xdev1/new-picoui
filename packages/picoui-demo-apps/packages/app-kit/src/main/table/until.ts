export { until };

/** A load whose waiting the table's signal ends, not the load itself: it may be another view's too. */
function until<T>(signal: AbortSignal, load: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    load.then(resolve, reject);
  });
}
