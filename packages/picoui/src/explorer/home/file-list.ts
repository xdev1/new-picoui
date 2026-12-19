import type { NavTreeElement, NavTreeItem, NavTreeNavigateDetail, TextFieldElement } from '../../main/index.js';

export type { FileList, FileListConfig, FileListEntry, FileListGroup };
export { createFileList };

// A list of files beside the chosen one, for the home's modules that show files as they are ("Agent notes", "API"):
// the list at the start edge (this package's nav tree, like a page's navigation: a headline with an icon, a folder per
// group), the chosen file's content beside it.
//
// A search above the list (the tree's slot `top`): the files that have every word typed, each with the number of
// places found, the words marked in the shown file.

// The name of the highlight of the words searched for (`::highlight(…)` in `home.css`).
const HIGHLIGHT = 'ui-explorer-search';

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
  /** Its folder in the list: the name of one of the groups. */
  group: string;
  /** Its path in the package: its entry's tooltip. */
  file: string;
  /** What is shown for it: its content as HTML. */
  html: string;
};

/** A folder of the list. */
type FileListGroup = {
  name: string;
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
  /** The folders, in the list's order. */
  groups: readonly FileListGroup[];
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
  /** Shows the file of the id; any other one: the first. */
  choose: (id: string) => void;
};

function createFileList(config: FileListConfig): FileList {
  const { groups, hrefOf, onChoose } = config;
  const element = document.createElement('div');

  element.className = 'ui-explorer__files';

  element.innerHTML = `
    <nav class="ui-explorer__files-nav">
      <ui-nav-tree collapsed-folders>
        <ui-text-field slot="top" class="ui-explorer__files-search" label="Search" clearable></ui-text-field>
      </ui-nav-tree>
      <ui-status-view kind="no-results" hidden></ui-status-view>
    </nav>
    <div class="ui-explorer__files-content"></div>
  `;

  const tree = element.querySelector<NavTreeElement>('ui-nav-tree')!;
  const content = element.querySelector<HTMLElement>('.ui-explorer__files-content')!;
  const search = element.querySelector<TextFieldElement>('.ui-explorer__files-search')!;
  const nothing = element.querySelector<HTMLElement>('ui-status-view')!;

  element.querySelector('nav')!.ariaLabel = config.label;
  tree.headline = config.label;
  tree.headlineIcon = config.icon;
  search.placeholder = config.searchPlaceholder;

  // The files in the folders' order (the tree has the folders by their first items), each with its text as the search
  // reads it.
  const names = groups.map(({ name }) => name);

  const entries = config.entries
    .map((entry) => ({ ...entry, text: textOf(entry.html) }))
    .toSorted((one, other) => names.indexOf(one.group) - names.indexOf(other.group));

  // The words searched for, in lower case; none: no search.
  let words: readonly string[] = [];

  // The list: every file in its folder; while searching, only the files with every word, without folders (a closed
  // one would hide them), each with the number of places found. An item's tooltip is its file's path.
  const showList = (): void => {
    const found = entries.flatMap((entry) => {
      const count = words.reduce((sum, word) => sum + countOf(entry.text, word), 0);

      return words.every((word) => entry.text.includes(word)) ? [{ ...entry, count }] : [];
    });

    tree.items = found.map(({ id, label, file, group, count }): NavTreeItem => ({
      id,
      label,
      href: hrefOf(id),
      description: file,
      ...(words.length === 0
        ? { folder: group }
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

  tree.folders = groups.map(({ name, icon }) => ({ name, icon }));

  let shown: string | undefined;

  const choose = (id: string): void => {
    const entry = entries.find((each) => each.id === id) ?? entries[0];

    if (entry === undefined) {
      return;
    }

    // The same file again: its places found, e.g. after another search.
    if (entry.id === shown) {
      showMarks(true);

      return;
    }

    shown = entry.id;
    tree.active = entry.id;
    content.innerHTML = entry.html;
    content.scrollTop = 0;
    showMarks(true);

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
