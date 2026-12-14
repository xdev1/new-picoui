export { edgeEnabled, matchByPrefix, stepEnabled };

// The next enabled item from `from` in the direction of `step`, around the ends (a menu wraps); `-1`: none enabled.
// From `-1`, ↓ starts at the first item and ↑ at the last.
function stepEnabled(count: number, isEnabled: (index: number) => boolean, from: number, step: 1 | -1): number {
  const start = from < 0 && step === -1 ? count : from;

  for (let offset = 1; offset <= count; offset++) {
    const index = (((start + offset * step) % count) + count) % count;

    if (isEnabled(index)) {
      return index;
    }
  }

  return -1;
}

// The first (`1`) or the last (`-1`) enabled item; `-1`: none.
function edgeEnabled(count: number, isEnabled: (index: number) => boolean, step: 1 | -1): number {
  return stepEnabled(count, isEnabled, -1, step);
}

// The type-ahead: the next enabled item whose label starts with the text. One letter looks from the item after the
// highlighted one on (so the same letter again goes on to the next), more letters from the highlighted one (it may
// still match).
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

    if (isEnabled(index) && labels[index]!.trim().toLocaleLowerCase().startsWith(prefix)) {
      return index;
    }
  }

  return -1;
}
