export { findEnabled, matchByPrefix, orderByGroup, stepActive };

// The options in the order they are shown: grouped by their headings, the groups in the order they first appear (the
// keyboard goes through them in that order too). Without `getGroup`, as they are.
function orderByGroup<T>(items: readonly T[], getGroup: ((item: T) => string | undefined) | undefined): readonly T[] {
  if (getGroup === undefined) {
    return items;
  }

  const groups = new Map<string | undefined, T[]>();

  for (const item of items) {
    const group = getGroup(item);
    const members = groups.get(group);

    if (members === undefined) {
      groups.set(group, [item]);
    } else {
      members.push(item);
    }
  }

  return [...groups.values()].flat();
}

// The first enabled index from `from` in the direction `step` (1 or -1), or -1.
function findEnabled(count: number, isEnabled: (index: number) => boolean, from: number, step: 1 | -1): number {
  for (let index = from; index >= 0 && index < count; index += step) {
    if (isEnabled(index)) {
      return index;
    }
  }

  return -1;
}

// Where the highlight goes by `delta` (±1, ±10): no wrap-around, disabled options skipped; with none highlighted, the
// first (down) or the last (up) enabled one. -1: no enabled option.
function stepActive(count: number, isEnabled: (index: number) => boolean, active: number, delta: number): number {
  const step = delta > 0 ? 1 : -1;

  if (active < 0) {
    return findEnabled(count, isEnabled, step > 0 ? 0 : count - 1, step);
  }

  const target = Math.min(Math.max(active + delta, 0), count - 1);
  const found = findEnabled(count, isEnabled, target, step);

  return found >= 0 ? found : findEnabled(count, isEnabled, target, step > 0 ? -1 : 1);
}

// The select's type-ahead: the first enabled option whose label starts with the typed text (any case), searched from
// the highlighted one on (a single letter from the one after it, so pressing it again goes through those options).
function matchByPrefix(
  labels: readonly string[],
  isEnabled: (index: number) => boolean,
  active: number,
  text: string,
): number {
  const prefix = text.toLocaleLowerCase();
  const start = text.length === 1 ? active + 1 : Math.max(active, 0);

  for (let offset = 0; offset < labels.length; offset++) {
    const index = (start + offset) % labels.length;

    if (isEnabled(index) && labels[index]!.toLocaleLowerCase().startsWith(prefix)) {
      return index;
    }
  }

  return -1;
}
