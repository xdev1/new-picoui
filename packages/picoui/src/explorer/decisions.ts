import { componentDecisions } from '../../.generated/examples/decisions.js';

export { decisionsHtml, pageOfFolder };

// The side "Decisions" of a page: what was decided for its components and why, the `about.md` of each one's folder
// (`src/main/api/elements/<folder>/`, `src/main/components/shared/<folder>/`), rendered by `npm run examples`. Shown
// as they are: the notes the project's coding agents work by.

// The folders whose decisions a page shows, by the page's id, in the page's order. A page without an entry has no
// such side.
const pageFolders: Readonly<Record<string, readonly string[]>> = {
  'inputs': ['text-field', 'textarea-field', 'number-field'],
  'choices': ['select-field', 'shared/combo'],
  'date-field': ['date-field'],
  'date-picker': ['date-picker', 'shared/date-picker'],
  'checkbox': ['checkbox'],
  'switch': ['switch'],
  'checkbox-group': ['checkbox'],
  'radio-group': ['checkbox'],
  'buttons': ['button'],
  'tabs': ['tabs'],
  'form-layout': ['form-layout', 'form-section', 'form-actions'],
  'data-table': ['data-table'],
  'file-upload': ['file-upload'],
  'file-picker': ['file-picker'],
  'tree-view': ['tree-view'],
  'list-detail': ['list-detail'],
  'event-calendar': ['event-calendar'],
  'badge': ['badge'],
  'meter': ['meter'],
  'sparkline': ['sparkline'],
  'avatar': ['avatar'],
  'typography': ['heading'],
  'layout': ['stack'],
  'card': ['card'],
  'split-panel': ['split-panel'],
  'alert': ['alert'],
  'description-list': ['description-list'],
  'status-view': ['status-view'],
  'login': ['login'],
  'nav-tree': ['nav-tree'],
  'top-bar': ['top-bar'],
  'cockpit': ['cockpit'],
  'app-frame': ['app-frame'],
  'page-header': ['page-header'],
  'dialogs': ['dialog', 'dialogs'],
  'toasts': ['toasts'],
  'menus': ['menu-button', 'context-menu', 'shared/menu'],
  'card-button': ['card-button'],
  'timeline': ['timeline'],
  'tooltip': ['tooltip'],
  'pagination': ['pagination'],
  'popover': ['popover'],
  'link': ['link'],
  'breadcrumb': ['breadcrumb'],
  'quick-search': ['quick-search'],
};

/** The decisions of the page's components, as markup; `undefined` for a page without any. */
function decisionsHtml(page: string): string | undefined {
  const texts = (pageFolders[page] ?? []).flatMap((folder) => {
    const decisions = componentDecisions[folder];

    // The file's path right below its title.
    return decisions === undefined ? [] : [
      decisions.html.replace(
        '</ui-heading>\n',
        `</ui-heading>\n<p class="explorer__decisions-file"><code>${decisions.file}</code></p>\n`,
      ),
    ];
  });

  return texts.length === 0 ? undefined : `
    <div class="example-page explorer__decisions">
      <p class="explorer__decisions-lead">
        What was decided here and why: the notes this project's coding agents work by, as they are in the source,
        each with its file's path in the package.
      </p>
      ${texts.join('')}
    </div>
  `;
}

/**
 * Where the decisions of the components' folder are shown: the id of the first page with them, and their place among
 * that page's; `undefined` for a folder on no page.
 */
function pageOfFolder(folder: string): { page: string; index: number } | undefined {
  const page = Object.keys(pageFolders).find((each) => pageFolders[each]!.includes(folder));

  return page === undefined ? undefined : { page, index: pageFolders[page]!.indexOf(folder) };
}
