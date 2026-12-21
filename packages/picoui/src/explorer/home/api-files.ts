import { apiFiles } from '../../../.generated/examples/api-files.js';
import { contentIcons } from '../explorer-page.js';
import { icon } from '../icons.js';
import type { FileList } from './file-list.js';
import { createFileList } from './file-list.js';

export { createApiFiles };

// The home's module "API": the files that declare the package's API, as they are in the source (highlighted by
// `npm run examples`, again when one of them changes while the explorer runs): the elements' declarations
// (`src/main/api/elements/`), the other types of the main entry (`src/main/api/`), and the React and the Vue
// wrappers' own (`react/api/`, `vue/api/`). A list of them at the start edge, the chosen one beside it with its path
// in the package, and a search (`file-list.ts`).

// The list's folders in their order, each with its icon: the stacks' of the pages' navigation; the types' Tabler's
// `braces` (MIT).
const groups = [
  { name: 'Elements', icon: contentIcons.vanilla },
  {
    name: 'Types',
    icon: icon(
      `<path d='M7 4a2 2 0 0 0-2 2v3a2 3 0 0 1-2 3a2 3 0 0 1 2 3v3a2 2 0 0 0 2 2M17 4a2 2 0 0 1 2 2v3a2 3 0 0 0 2 3a2 3 0 0 0-2 3v3a2 2 0 0 1-2 2'/>`,
    ),
  },
  { name: 'React', icon: contentIcons.react },
  { name: 'Vue', icon: contentIcons.vue },
] as const;

/** `onChoose(id)`: the user chose a file in the list. */
function createApiFiles(onChoose: (id: string) => void): FileList {
  return createFileList({
    label: 'API',
    icon: contentIcons.api,
    searchPlaceholder: 'Search the API',
    groups,
    // A file's name without its extension: the list is narrow.
    entries: apiFiles.map(({ id, group, name, file, html }) => ({
      id,
      label: name.replace(/\.ts$/, ''),
      group,
      file,
      html: `<div class="example-page ui-explorer__api-file">
        <ui-heading level="1" class="example-page__title">${name}</ui-heading>
        <p class="ui-explorer__api-path"><code>${file}</code></p>
        <pre class="example-page__snippet"><code>${html}</code></pre>
      </div>`,
    })),
    hrefOf: (id) => `#home/api/${id}`,
    onChoose,
  });
}
