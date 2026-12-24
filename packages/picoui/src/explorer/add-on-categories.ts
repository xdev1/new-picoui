import { icon } from './icons.js';

export { addOnCategories, addOnCategoryOf };

const OTHER_ID = 'other';

// The folders of the packages beside this one (`explorer-pages.ts`), in the menu's order: a package names its
// category's id. The explorer's own line icons.
const addOnCategories = [
  // Charts, diagrams, maps.
  {
    id: 'visualization',
    name: 'Visualization',
    icon: icon(`<path d='M4 20h16M6 16v-5M10.5 16V6M15 16v-7M19 16v-3'/>`),
  },
  // Managing files, showing them: PDF, office apps.
  {
    id: 'files',
    name: 'Files',
    icon: icon(`<path d='M14 3v5h5M7 3h7l5 5v13H5V3zM9 13h6M9 17h6'/>`),
  },
  // Rich text, code.
  {
    id: 'editors',
    name: 'Editors',
    icon: icon(`<path d='M4 20h4L19 9l-4-4L4 16zM13 7l4 4'/>`),
  },
  {
    id: OTHER_ID,
    name: 'Other',
    icon: icon(`<path d='M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4'/>`),
  },
] as const;

/** The id of a package's category: the one it names, `other` for none or an unknown one. */
function addOnCategoryOf(category: string | undefined): string {
  return addOnCategories.find(({ id }) => id === category)?.id ?? OTHER_ID;
}
