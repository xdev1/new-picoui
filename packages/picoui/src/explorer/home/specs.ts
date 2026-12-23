import { specFiles } from '../../../.generated/examples/spec-files.js';
import { addTypePreviews } from '../api/type-preview.js';
import { contentIcons } from '../explorer-page.js';
import { icon, icons } from '../icons.js';
import type { FileList, FileListFolder } from './file-list.js';
import { createFileList } from './file-list.js';

export { createSpecs };

// The home's module "Specs": the package's files of notes and the files that declare its API, as they are in the
// source (rendered and highlighted by `npm run examples`, again when one of them changes while the explorer runs). A
// list of them at the start edge in their folders, the chosen one beside it with its path, and a search
// (`file-list.ts`):
// - "General": the package's own notes (`AGENTS.md`, `CONVENTIONS.md`).
// - The folders of the API as they are in the package (a folder per folder of the API, a subfolder in it per folder
//   of its own): the main entry's types (`src/main/api/`, an element's folder with its notes, `about.md`, and its
//   declaration), and the React and the Vue wrappers' own (`react/api/`, `vue/api/`).
// - "Internal": the notes of the internal parts (`src/main/components/shared/`).

// The icons of the list's own headings: Tabler's `file-text` and `box` (MIT); the API's folders have a folder.
const groupIcons: Readonly<Record<string, string>> = {
  General: icon(
    `<path d='M14 3v4a1 1 0 0 0 1 1h4'/><path d='M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2zM9 9h1M9 13h6M9 17h6'/>`,
  ),
  Internal: icon(`<path d='M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5'/>`),
};

// The header of a file: its name (a file of notes: its title), its path and its number of lines; it stays while the
// content scrolls. Back and Forward are the home's app frame's (`home.ts`).
function headerOf(name: string, file: string, lines: number): string {
  return `<div class="explorer__api-header">
    <ui-heading level="1" class="example-page__title">${name}</ui-heading>
    <p class="explorer__api-path"><code>${file}</code> · ${lines} ${lines === 1 ? 'line' : 'lines'}</p>
  </div>`;
}

// What is shown of a file: its header, then its notes or its source.
function htmlOf({ kind, title, name, file, lines, html }: (typeof specFiles)[number]): string {
  return kind === 'notes'
    ? `<div class="example-page explorer__spec-file explorer__decisions">${
      headerOf(title ?? name, file, lines)
    }${html}</div>`
    : `<div class="example-page explorer__spec-file">
        ${headerOf(name, file, lines)}
        <ui-code-block><pre class="example-page__snippet"><code>${html}</code></pre></ui-code-block>
      </div>`;
}

// The list's folders, in the order of their files: a folder per heading ("General", a folder of the API,
// "Internal"), and in it a folder per folder of its own (`elements/badge`).
const folders: readonly FileListFolder[] = [
  ...new Map(
    specFiles.flatMap(({ group, folder }): [string, FileListFolder][] => {
      const own: [string, FileListFolder] = [group, { name: group, icon: groupIcons[group] ?? icons.folder }];

      return folder === undefined
        ? [own]
        : [own, [`${group}/${folder}`, { name: folder, folder: group, icon: icons.folder }]];
    }),
  ).values(),
];

/** `onChoose(id)`: the user chose a file in the list. */
function createSpecs(onChoose: (id: string) => void): FileList {
  const list = createFileList({
    label: 'Specs',
    icon: contentIcons.api,
    searchPlaceholder: 'Search the specs',
    folders,
    entries: specFiles.map((spec) => ({
      id: spec.id,
      label: spec.name,
      folder: spec.folder ?? spec.group,
      file: spec.file,
      html: htmlOf(spec),
    })),
    hrefOf: (id) => `#home/specs/${id}`,
    onChoose,
  });

  // A type's preview, on a name that links to its declaration.
  addTypePreviews(list.element);

  return list;
}
