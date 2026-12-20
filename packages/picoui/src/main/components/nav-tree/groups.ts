export type { NavEntry, NavGroup };
export { entriesOf, foldersOf, groupsOf };

type Grouped = { group?: string; folder?: string };

// A group or a folder: its name (`''` for the items without one) and its items, in the order given.
type NavGroup<T> = { name: string; items: readonly T[] };

// An entry of a group's second level: an item without a folder, or a folder.
type NavEntry<T> = { item: T } | { folder: NavGroup<T> };

function grouped<T>(items: readonly T[], nameOf: (item: T) => string): NavGroup<T>[] {
  const groups = new Map<string, T[]>([['', []]]);

  for (const item of items) {
    const name = nameOf(item);
    const list = groups.get(name);

    if (list === undefined) {
      groups.set(name, [item]);
    } else {
      list.push(item);
    }
  }

  return [...groups].map(([name, list]) => ({ name, items: list })).filter((group) => group.items.length > 0);
}

// The groups in the order of their first item; the items without a group come first.
function groupsOf<T extends Grouped>(items: readonly T[]): NavGroup<T>[] {
  return grouped(items, (item) => item.group ?? '');
}

// The second level of a group: its items without a folder first (`loose`), then its folders, in the order of their
// first item.
function foldersOf<T extends Grouped>(items: readonly T[]): { loose: readonly T[]; folders: NavGroup<T>[] } {
  const groups = grouped(items, (item) => item.folder ?? '');
  const [first] = groups;

  return first?.name === '' ? { loose: first.items, folders: groups.slice(1) } : { loose: [], folders: groups };
}

// The second level of a group as one list, in the order given: an item without a folder at its place, a folder at
// its first item's.
function entriesOf<T extends Grouped>(items: readonly T[]): NavEntry<T>[] {
  const entries: NavEntry<T>[] = [];
  const folders = new Map<string, T[]>();

  for (const item of items) {
    if (item.folder === undefined || item.folder === '') {
      entries.push({ item });
    } else {
      const list = folders.get(item.folder);

      if (list === undefined) {
        const created = [item];

        folders.set(item.folder, created);
        entries.push({ folder: { name: item.folder, items: created } });
      } else {
        list.push(item);
      }
    }
  }

  return entries;
}
