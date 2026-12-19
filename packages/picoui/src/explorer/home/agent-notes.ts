import { agentNotes } from '../../../.generated/examples/decisions.js';
import { constant } from '../../main/components/shared/utils.js';
import type { NavTreeElement, NavTreeItem, NavTreeNavigateDetail, TextFieldElement } from '../../main/index.js';
import { pageOfFolder } from '../decisions.js';
import { icon } from '../icons.js';
import { FOLDER_ICONS } from '../page-icons.js';

export type { AgentNotes };
export { createAgentNotes };

// The home's module "Agent notes": every file of notes the project's coding agents work by (the package's
// `AGENTS.md` and `CONVENTIONS.md`, each component's `AGENTS.md`; rendered by `npm run examples`), a list of them at
// the start edge (this package's nav tree, like a page's navigation: a headline with an icon), the chosen one beside it with its path in the package.
//
// A search above the list (the tree's slot `top`): the files that have every word typed, each with the number of
// places found, the words marked in the shown file.
//
// The list's folders, like a page's navigation: "General" (the package's own files), then the folders of the
// explorer's pages ("Forms", …: a component's file is in the folder of the page that shows its decisions), then
// "Internal" (the parts in `shared/`, and what is on no page).

const COMPONENTS_PATH = 'src/main/components/';
const GENERAL_GROUP = 'General';
const INTERNAL_GROUP = 'Internal';

// The labels of the package's own files, by their paths.
const generalLabels: Readonly<Record<string, string>> = constant({
  'AGENTS.md': 'Package',
  'CONVENTIONS.md': 'Conventions',
});

// The groups of the components on no page, by their folders.
const ownGroups: Readonly<Record<string, string>> = constant({
  'app-root': 'App',
});

// The icons of the list's own folders, by their names: Tabler's `file-text` and `box` (MIT). The others have their
// folder's of the explorer's pages.
const ownIcons: Readonly<Record<string, string>> = constant({
  [GENERAL_GROUP]: icon(
    `<path d='M14 3v4a1 1 0 0 0 1 1h4'/><path d='M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2zM9 9h1M9 13h6M9 17h6'/>`,
  ),
  [INTERNAL_GROUP]: icon(`<path d='M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5'/>`),
});

// The list's headline's: Tabler's `robot` (MIT), simplified.
const headlineIcon = icon(
  `<rect x='6' y='8' width='12' height='10' rx='2'/><path d='M12 8V5M10 5h4M3 12v3M21 12v3M9.5 12v.01M14.5 12v.01M10 15h4'/>`,
);

const folderIcons: Readonly<Record<string, string>> = FOLDER_ICONS;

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

// A file's label: its title without its article ("The tooltip" is "Tooltip").
function labelOf(title: string): string {
  const text = title.replace(/^The /, '');

  return text.charAt(0).toUpperCase() + text.slice(1);
}

type AgentNotes = {
  /** The module's content. */
  element: HTMLElement;
  /** Shows the file of the id; any other one: the first. */
  choose: (id: string) => void;
};

/** `pages`: the explorer's pages, with their folders; `onChoose(id)`: the user chose a file in the list. */
function createAgentNotes(pages: readonly NavTreeItem[], onChoose: (id: string) => void): AgentNotes {
  const element = document.createElement('div');

  element.className = 'ui-explorer__notes';

  element.innerHTML = `
    <nav class="ui-explorer__notes-nav" aria-label="Agent notes">
      <ui-nav-tree headline="Agent notes" collapsed-folders>
        <ui-text-field slot="top" class="ui-explorer__notes-search" label="Search" placeholder="Search the notes"
          clearable>
        </ui-text-field>
      </ui-nav-tree>
      <ui-status-view kind="no-results" hidden></ui-status-view>
    </nav>
    <div class="ui-explorer__notes-content"></div>
  `;

  const tree = element.querySelector<NavTreeElement>('ui-nav-tree')!;
  const content = element.querySelector<HTMLElement>('.ui-explorer__notes-content')!;
  const search = element.querySelector<TextFieldElement>('.ui-explorer__notes-search')!;
  const nothing = element.querySelector<HTMLElement>('ui-status-view')!;

  tree.headlineIcon = headlineIcon;

  const pageIds = pages.map((page) => page.id);
  // The pages' folders, and the groups of the components on no page (a group that no page has: after them).
  const folders = [...new Set([...pages.flatMap((page) => page.folder ?? []), ...Object.values(ownGroups)])];
  const groups = [GENERAL_GROUP, ...folders, INTERNAL_GROUP];

  // A file's group, and its place in it: its page's.
  const placeOf = (file: string): { group: string; order: number } => {
    if (!file.startsWith(COMPONENTS_PATH)) {
      return { group: GENERAL_GROUP, order: 0 };
    }

    const folder = file.slice(COMPONENTS_PATH.length, file.lastIndexOf('/'));
    const place = folder.startsWith('shared/') ? undefined : pageOfFolder(folder);
    const group = ownGroups[folder] ?? pages.find((each) => each.id === place?.page)?.folder ?? INTERNAL_GROUP;

    // In its page's place, and among that page's files in theirs.
    return { group, order: place === undefined ? pageIds.length : pageIds.indexOf(place.page) + place.index / 100 };
  };

  // The files in the list's order (the folders in theirs: the tree has them by their first items), each with its
  // text as the search reads it (lower case).
  const entries = agentNotes
    .map((note) => ({ note, ...placeOf(note.file), text: textOf(note.html) }))
    .toSorted((one, other) => groups.indexOf(one.group) - groups.indexOf(other.group) || one.order - other.order);

  // The words searched for, in lower case; none: no search.
  let words: readonly string[] = [];

  // The list: every file in its folder; while searching, only the files with every word, without folders (a closed
  // one would hide them), each with the number of places found. An item's tooltip is its file's path.
  const showList = (): void => {
    const found = entries.flatMap((entry) => {
      const count = words.reduce((sum, word) => sum + countOf(entry.text, word), 0);

      return words.every((word) => entry.text.includes(word)) ? [{ ...entry, count }] : [];
    });

    tree.items = found.map(({ note, group, count }): NavTreeItem => ({
      id: note.id,
      label: generalLabels[note.file] ?? labelOf(note.title),
      href: `#home/agent-notes/${note.id}`,
      description: note.file,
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

  tree.folders = groups.map((name) => ({ name, icon: ownIcons[name] ?? folderIcons[name] }));

  let shown = '';

  const choose = (id: string): void => {
    const note = agentNotes.find((each) => each.id === id) ?? agentNotes[0];

    if (note === undefined) {
      return;
    }

    // The same file again: its places found, e.g. after another search.
    if (note.id === shown) {
      showMarks(true);

      return;
    }

    shown = note.id;
    tree.active = note.id;

    // The file's path right below its title.
    content.innerHTML = `<div class="example-page ui-explorer__decisions">${
      note.html.replace('</h1>\n', `</h1>\n<p class="ui-explorer__decisions-file"><code>${note.file}</code></p>\n`)
    }</div>`;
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
