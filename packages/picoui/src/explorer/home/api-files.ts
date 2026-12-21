import { apiFiles } from '../../../.generated/examples/api-files.js';
import { addTypePreviews } from '../api/type-preview.js';
import { contentIcons } from '../explorer-page.js';
import { icons } from '../icons.js';
import type { FileList, FileListFolder } from './file-list.js';
import { createFileList } from './file-list.js';

export { createApiFiles };

// The home's module "API": the files that declare the package's API, as they are in the source (highlighted by
// `npm run examples`, again when one of them changes while the explorer runs): the main entry's types
// (`src/main/api/`, the elements' declarations in its `elements/`), and the React and the Vue wrappers' own
// (`react/api/`, `vue/api/`). A list of them at the start edge in their folders as they are in the package (a folder
// per folder of the API, a subfolder in it per folder of its own), the chosen one beside it with its path, and a
// search (`file-list.ts`).

// The steps through the places of the module, each with its label (its arrow: `home.css`).
const stepLabels = { back: 'Back', forward: 'Forward' } as const;

type Step = keyof typeof stepLabels;

// The header of a file: its name and its path, and the steps at its end; it stays while the source scrolls.
function headerOf(name: string, file: string): string {
  const steps = (Object.keys(stepLabels) as Step[]).map((step) =>
    `<ui-tooltip text="${stepLabels[step]}">
      <ui-button variant="subtle" aria-label="${stepLabels[step]}" data-step="${step}" disabled>
        <span class="explorer__api-step-icon" data-step-icon="${step}"></span>
      </ui-button>
    </ui-tooltip>`
  );

  return `<div class="explorer__api-header">
    <div>
      <ui-heading level="1" class="example-page__title">${name}</ui-heading>
      <p class="explorer__api-path"><code>${file}</code></p>
    </div>
    <ui-cluster gap="extra-small" class="explorer__api-steps">${steps.join('')}</ui-cluster>
  </div>`;
}

// Whether an entry of the history is a place of this module (`#home/api`, `#home/api/…`).
function isApiPlace(entry: NavigationHistoryEntry | undefined): boolean {
  const hash = entry?.url === null || entry?.url === undefined ? '' : new URL(entry.url).hash;

  return hash === '#home/api' || hash.startsWith('#home/api/');
}

// The list's folders, in the order of their files: a folder per folder of the API (`src/main/api`), and in it a
// folder per folder of its own (`data-table`).
const folders: readonly FileListFolder[] = [
  ...new Map(
    apiFiles.flatMap(({ group, folder }): [string, FileListFolder][] => {
      const own: [string, FileListFolder] = [group, { name: group, icon: icons.folder }];

      return folder === undefined
        ? [own]
        : [own, [`${group}/${folder}`, { name: folder, folder: group, icon: icons.folder }]];
    }),
  ).values(),
];

/**
 * `onChoose(id)`: the user chose a file in the list. Back and Forward in a file's header are steps in the browser's
 * history, each only while the entry it leads to is a place of this module too (a file, a declaration in it).
 */
function createApiFiles(onChoose: (id: string) => void): FileList {
  const list = createFileList({
    label: 'API',
    icon: contentIcons.api,
    searchPlaceholder: 'Search the API',
    folders,
    entries: apiFiles.map(({ id, group, folder, name, file, html }) => ({
      id,
      label: name,
      folder: folder ?? group,
      file,
      html: `<div class="example-page explorer__api-file">
        ${headerOf(name, file)}
        <pre class="example-page__snippet"><code>${html}</code></pre>
      </div>`,
    })),
    hrefOf: (id) => `#home/api/${id}`,
    onChoose,
  });

  // The steps of the shown file: possible or not, by the entries before and after the current one.
  const showSteps = (): void => {
    const entries = navigation.entries();
    const index = navigation.currentEntry?.index ?? -1;
    const possible: Record<Step, boolean> = {
      back: index > 0 && isApiPlace(entries[index - 1]),
      forward: index >= 0 && isApiPlace(entries[index + 1]),
    };

    for (const button of list.element.querySelectorAll<HTMLElement & { disabled: boolean }>('[data-step]')) {
      button.disabled = !possible[button.dataset['step'] as Step];
    }
  };

  // A type's preview, on a name that links to its declaration.
  addTypePreviews(list.element);

  list.element.addEventListener('click', (event) => {
    const step = (event.target as Element).closest<HTMLElement>('[data-step]')?.dataset['step'];

    if (step === 'back') {
      history.back();
    } else if (step === 'forward') {
      history.forward();
    }
  });

  // A choice in the list, a link in a source, a step: a new current entry. The module lives as long as the page.
  navigation.addEventListener('currententrychange', showSteps);
  showSteps();

  return {
    element: list.element,
    choose: (id) => {
      list.choose(id);
      showSteps();
    },
  };
}
