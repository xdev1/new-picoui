import type { NavTreeElement, NavTreeItem, NavTreeNavigateDetail, TextFieldElement } from '../../main/index.js';

export type { FileList, FileListConfig, FileListEntry, FileListFolder };
export { createFileList };

// A list of files beside the chosen one, for the home's modules that show files as they are ("Agent notes", "API"):
// the list at the start edge (this package's nav tree, like a page's navigation: a headline with an icon, headings
// and folders), the chosen file's content beside it.
//
// A search above the list (the tree's slot `top`): the files that have every word typed, each with the number of
// places found, the words marked in the shown file.

// The name of the highlight of the words searched for (`::highlight(…)` in `home.css`).
const HIGHLIGHT = 'explorer-search';

// A file's text, as the search reads it: its HTML's text in lower case.
function textOf(html: string): string {
  const element = document.createElement('div');

  element.innerHTML = html;

  return (element.textContent ?? '').toLowerCase();
}

// How often a word is in a text.
function countOf(text: string, word: string): number {
  return text.split(word).length - 1;
}

// The places of the words in an element's text, in the document's order.
function rangesOf(root: Node, words: readonly string[]): Range[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const ranges: Range[] = [];

  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const text = (node.textContent ?? '').toLowerCase();

    for (const word of words) {
      for (let start = text.indexOf(word); start !== -1; start = text.indexOf(word, start + word.length)) {
        const range = new Range();

        range.setStart(node, start);
        range.setEnd(node, start + word.length);
        ranges.push(range);
      }
    }
  }

  return ranges;
}

/** A file of the list. */
type FileListEntry = {
  /** Its id: what is left of the hash after the module. */
  id: string;
  /** Its name in the list. */
  label: string;
  /** Its heading in the list; left out: none. */
  group?: string;
  /** Its folder in the list (under its heading): the name of one of the folders; left out: none. */
  folder?: string;
  /** Its path in the package: its entry's tooltip. */
  file: string;
  /** What is shown for it: its content as HTML. */
  html: string;
};

/** A folder of the list. */
type FileListFolder = {
  name: string;
  /** The heading it is under; left out: none. */
  group?: string;
  /** The folder it is in (a subfolder of the list); left out: none. */
  folder?: string;
  /** A CSS image; left out: none. */
  icon?: string;
};

type FileListConfig = {
  /** The list's headline, and its name for assistive tech. */
  label: string;
  /** The headline's icon, a CSS image. */
  icon: string;
  /** The text in the empty search field. */
  searchPlaceholder: string;
  /** The folders, in the list's order under each heading. */
  folders: readonly FileListFolder[];
  /** The files, each folder's in their order. */
  entries: readonly FileListEntry[];
  /** The hash of a file. */
  hrefOf: (id: string) => string;
  /** The user chose a file in the list. */
  onChoose: (id: string) => void;
};

type FileList = {
  /** The module's content. */
  element: HTMLElement;
  /**
   * Shows the file of the id, with a place after it (`types/menu/MenuEntry`: the declaration's name, an element
   * `[data-declaration]` of its content) scrolled into view and marked; any other id: the first file.
   */
  choose: (id: string) => void;
};

function createFileList(config: FileListConfig): FileList {
  const { folders, hrefOf, onChoose } = config;
  const element = document.createElement('div');

  element.className = 'explorer__files';

  element.innerHTML = `
    <nav class="explorer__files-nav">
      <ui-nav-tree collapsed-folders>
        <ui-text-field slot="top" class="explorer__files-search" label="Search" clearable></ui-text-field>
      </ui-nav-tree>
      <ui-status-view kind="no-results" hidden></ui-status-view>
    </nav>
    <div class="explorer__files-content"></div>
  `;

  const tree = element.querySelector<NavTreeElement>('ui-nav-tree')!;
  const content = element.querySelector<HTMLElement>('.explorer__files-content')!;
  const search = element.querySelector<TextFieldElement>('.explorer__files-search')!;
  const nothing = element.querySelector<HTMLElement>('ui-status-view')!;

  element.querySelector('nav')!.ariaLabel = config.label;
  tree.headline = config.label;
  tree.headlineIcon = config.icon;
  search.placeholder = config.searchPlaceholder;

  // The files by their headings in the order they first come, under each the files without a folder first, then the
  // folders in their order (the tree has the headings and the folders by their first items); each file with its
  // text as the search reads it.
  const headings = [...new Set(config.entries.map(({ group }) => group ?? ''))];
  const folderIndex = (entry: FileListEntry): number =>
    folders.findIndex(({ name, group }) => name === entry.folder && (group ?? '') === (entry.group ?? ''));

  const entries = config.entries
    .map((entry) => ({ ...entry, text: textOf(entry.html) }))
    .toSorted((one, other) =>
      headings.indexOf(one.group ?? '') - headings.indexOf(other.group ?? '') || folderIndex(one) - folderIndex(other)
    );

  // The words searched for, in lower case; none: no search.
  let words: readonly string[] = [];

  // The list: every file in its folder; while searching, only the files with every word, without folders (a closed
  // one would hide them), each with the number of places found. An item's tooltip is its file's path.
  const showList = (): void => {
    const found = entries.flatMap((entry) => {
      const count = words.reduce((sum, word) => sum + countOf(entry.text, word), 0);

      return words.every((word) => entry.text.includes(word)) ? [{ ...entry, count }] : [];
    });

    tree.items = found.map(({ id, label, file, group, folder, count }): NavTreeItem => ({
      id,
      label,
      href: hrefOf(id),
      description: file,
      ...(group === undefined ? {} : { group }),
      ...(words.length === 0
        ? folder === undefined ? {} : { folder }
        : { badge: { text: String(count), tone: 'neutral', label: `${count} found` } }),
    }));

    nothing.hidden = found.length > 0;
  };

  // Marks the words in the shown file (the CSS Custom Highlight API: no change of its markup); `scroll`: the first
  // place into view.
  const showMarks = (scroll: boolean): void => {
    const ranges = words.length === 0 ? [] : rangesOf(content, words);

    if (ranges.length === 0) {
      CSS.highlights.delete(HIGHLIGHT);
    } else {
      CSS.highlights.set(HIGHLIGHT, new Highlight(...ranges));
    }

    if (scroll) {
      ranges[0]?.startContainer.parentElement?.scrollIntoView({ block: 'center' });
    }
  };

  tree.folders = folders.map(({ name, group, folder, icon }) => ({
    name,
    ...(group === undefined ? {} : { group }),
    ...(folder === undefined ? {} : { folder }),
    ...(icon === undefined ? {} : { icon }),
  }));

  let shown: string | undefined;

  // The file of an id, and what is after its id: the file's own (`types/menu`), else the one whose id is the longest
  // start of it (`types/menu/MenuEntry`: the place `MenuEntry`), else the first.
  const entryOf = (id: string): { entry: (typeof entries)[number] | undefined; place: string } => {
    const own = entries.find((each) => each.id === id);

    if (own !== undefined) {
      return { entry: own, place: '' };
    }

    const start = entries
      .filter((each) => id.startsWith(`${each.id}/`))
      .reduce<(typeof entries)[number] | undefined>(
        (longest, each) => (longest === undefined || each.id.length > longest.id.length ? each : longest),
        undefined,
      );

    return start === undefined
      ? { entry: entries[0], place: '' }
      : { entry: start, place: id.slice(start.id.length + 1) };
  };

  // The place of a file into view, marked (`data-current`, until another place is chosen); `false` without it.
  const showPlace = (place: string): boolean => {
    for (const current of content.querySelectorAll('[data-current]')) {
      current.removeAttribute('data-current');
    }

    const target = place === ''
      ? null
      : [...content.querySelectorAll<HTMLElement>('[data-declaration]')].find((each) =>
        each.dataset['declaration'] === place
      );

    if (target === undefined || target === null) {
      return false;
    }

    target.setAttribute('data-current', '');
    target.scrollIntoView({ block: 'center' });

    return true;
  };

  const choose = (id: string): void => {
    const { entry, place } = entryOf(id);

    if (entry === undefined) {
      return;
    }

    // The same file again: its place, else its places found, e.g. after another search.
    if (entry.id === shown) {
      if (!showPlace(place)) {
        showMarks(true);
      }

      return;
    }

    shown = entry.id;
    tree.active = entry.id;
    content.innerHTML = entry.html;
    content.scrollTop = 0;
    showMarks(!showPlace(place));

    // The file's entry in view (a link to a file far down the list), once the tree has rendered it.
    requestAnimationFrame(() => {
      tree.shadowRoot?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' });
    });
  };

  tree.addEventListener('navigate', (event) => {
    const { id } = (event as CustomEvent<NavTreeNavigateDetail>).detail;

    // Not the home's: its frame takes a `navigate` as a choice of a module.
    event.stopPropagation();
    event.preventDefault();
    choose(id);
    onChoose(id);
  });

  // The search: the list at once, the marks in the shown file; Enter shows the first file found.
  search.addEventListener('input', () => {
    words = search.value.toLowerCase().split(/\s+/).filter((word) => word !== '');
    showList();
    showMarks(false);
  });

  search.addEventListener('keydown', (event) => {
    const first = tree.items[0];

    if (event.key === 'Enter' && words.length > 0 && first !== undefined) {
      choose(first.id);
      onChoose(first.id);
    }
  });

  showList();
  choose('');

  return { element, choose };
}
