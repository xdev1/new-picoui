export { everyOf, filterBy, mapAll, someOf };

/** `every()` with a test that waits; one item after the other, so no more is asked than needed. */
async function everyOf<T>(items: Iterable<T>, test: (item: T) => Promise<boolean>): Promise<boolean> {
  for (const item of items) {
    if (!(await test(item))) {
      return false;
    }
  }

  return true;
}

/** `some()` with a test that waits; one item after the other. */
async function someOf<T>(items: Iterable<T>, test: (item: T) => Promise<boolean>): Promise<boolean> {
  for (const item of items) {
    if (await test(item)) {
      return true;
    }
  }

  return false;
}

/**
 * `map()` with a function that waits; all items at once, so what they ask of the store at the same
 * moment is asked together (`Rows`).
 */
function mapAll<T, R>(items: Iterable<T>, run: (item: T) => Promise<R>): Promise<R[]> {
  return Promise.all([...items].map(run));
}

/** `filter()` with a test that waits; all items at once, like `mapAll()`. */
async function filterBy<T>(items: Iterable<T>, test: (item: T) => Promise<boolean>): Promise<readonly T[]> {
  const all = [...items];
  const kept = await mapAll(all, test);

  return all.filter((_, index) => kept[index]);
}
