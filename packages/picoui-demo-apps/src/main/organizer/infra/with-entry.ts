export { withEntry };

/** The list with an entry kept: in place of the one with its id, else at its end. */
const withEntry = <Entry extends { id: string }>(entries: readonly Entry[], entry: Entry): readonly Entry[] =>
  entries.some(({ id }) => id === entry.id)
    ? entries.map((each) => (each.id === entry.id ? entry : each))
    : [...entries, entry];
