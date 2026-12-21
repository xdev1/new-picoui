export type { NavEntry, NavGroup };
export { entriesOf, folderPathOf, foldersOf, groupsOf, outerFolderOf };

type Grouped = { group?: string; folder?: string };

// A folder as far as its place is concerned: its name, its group, the folder it is in.
type PlacedFolder = { name: string; group?: string; folder?: string };

// The folder of an item (`T`'s `folder`): its name, `undefined` for none.
type FolderOf<T> = (item: T) => string | undefined;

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

/**
 * The folders an item is in, the outer one first: its own folder, and the folder that one is in (`folders`: their
 * `folder`, in the item's group). At most two: a folder in a subfolder counts as that subfolder. `[]` for none.
 */
function folderPathOf(folders: readonly PlacedFolder[], item: Grouped): string[] {
  const group = item.group ?? '';
  const path: string[] = [];

  for (let name = item.folder; name !== undefined && name !== '' && !path.includes(name);) {
    path.unshift(name);
    name = folders.find((folder) => folder.name === name && (folder.group ?? '') === group)?.folder;
  }

  return path.slice(0, 2);
}

/** The outer folder of an item (`folderPathOf`): where the top bar and the cockpit show it, one level of folders. */
function outerFolderOf(folders: readonly PlacedFolder[]): FolderOf<Grouped> {
  return (item) => folderPathOf(folders, item)[0];
}

// The second level of a group: its items without a folder first (`loose`), then its folders, in the order of their
// first item. `folderOf`: an item's folder, by default its `folder`.
function foldersOf<T extends Grouped>(
  items: readonly T[],
  folderOf: FolderOf<T> = (item) => item.folder,
): { loose: readonly T[]; folders: NavGroup<T>[] } {
  const groups = grouped(items, (item) => folderOf(item) ?? '');
  const [first] = groups;

  return first?.name === '' ? { loose: first.items, folders: groups.slice(1) } : { loose: [], folders: groups };
}

// A level of a group (or of a folder) as one list, in the order given: an item without a folder at its place, a folder
// at its first item's. `folderOf`: an item's folder on this level, by default its `folder`.
function entriesOf<T extends Grouped>(
  items: readonly T[],
  folderOf: FolderOf<T> = (item) => item.folder,
): NavEntry<T>[] {
  const entries: NavEntry<T>[] = [];
  const folders = new Map<string, T[]>();

  for (const item of items) {
    const name = folderOf(item);

    if (name === undefined || name === '') {
      entries.push({ item });
    } else {
      const list = folders.get(name);

      if (list === undefined) {
        const created = [item];

        folders.set(name, created);
        entries.push({ folder: { name, items: created } });
      } else {
        list.push(item);
      }
    }
  }

  return entries;
}
