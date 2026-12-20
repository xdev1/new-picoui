import { agentNotes } from '../../../.generated/examples/decisions.js';
import { constant } from '../../main/components/shared/utils.js';
import type { NavTreeItem } from '../../main/index.js';
import { pageOfFolder } from '../decisions.js';
import { icon } from '../icons.js';
import { FOLDER_ICONS } from '../page-icons.js';
import type { FileList, FileListEntry } from './file-list.js';
import { createFileList } from './file-list.js';

export { createAgentNotes };

// The home's module "Agent notes": every file of notes the project's coding agents work by (the package's
// `AGENTS.md` and `CONVENTIONS.md`, each component's `AGENTS.md`; rendered by `npm run examples`), a list of them at
// the start edge, the chosen one beside it with its path in the package, and a search (`file-list.ts`).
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

// A file's label: its title without its article ("The tooltip" is "Tooltip").
function labelOf(title: string): string {
  const text = title.replace(/^The /, '');

  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** `pages`: the explorer's pages, with their folders; `onChoose(id)`: the user chose a file in the list. */
function createAgentNotes(pages: readonly NavTreeItem[], onChoose: (id: string) => void): FileList {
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

  // The files, each folder's in the order of the pages; a file's path right below its title.
  const entries = agentNotes
    .map((note) => ({ note, ...placeOf(note.file) }))
    .toSorted((one, other) => one.order - other.order)
    .map(({ note, group }): FileListEntry => ({
      id: note.id,
      label: generalLabels[note.file] ?? labelOf(note.title),
      group,
      file: note.file,
      html: `<div class="example-page ui-explorer__decisions">${
        note.html.replace(
          '</ui-heading>\n',
          `</ui-heading>\n<p class="ui-explorer__decisions-file"><code>${note.file}</code></p>\n`,
        )
      }</div>`,
    }));

  return createFileList({
    label: 'Agent notes',
    icon: headlineIcon,
    searchPlaceholder: 'Search the notes',
    groups: groups.map((name) => ({ name, icon: ownIcons[name] ?? folderIcons[name] })),
    entries,
    hrefOf: (id) => `#home/agent-notes/${id}`,
    onChoose,
  });
}
