import * as own from '../../.generated/examples/pages.js';
import { addOnCategories, addOnCategoryOf } from './add-on-categories.js';
import type { ExamplePages, PageOverviews } from './example-block.js';

export type { ExplorerPages };
export { examplePages, morePages, pageOverviews };

/**
 * The pages a package beside this one adds to the group "Components", below the heading
 * "Add-ons", written in Markdown like this package's
 * (`src/explorer/<id>/<id>.md` of that package).
 */
type ExplorerPages = {
  /** The id of the package's category, its folder in the menu (`addOnCategories`); none or an unknown one: "Other". */
  readonly category?: string;
  readonly pages: readonly {
    /** The first segment of the page's hash, and the name of its file. */
    readonly id: string;
    readonly title: string;
    /** One line, on the page's card of the start page. */
    readonly description: string;
    /** A CSS image. */
    readonly icon: string;
    /** Loads the page's playground, a custom element that is not registered; none without it. */
    readonly playground?: () => Promise<CustomElementConstructor>;
  }[];
  /** What `npm run examples` made of the package's Markdown (its `.generated/examples/pages.ts`). */
  readonly examplePages: ExamplePages;
  readonly pageOverviews: PageOverviews;
};

// Every package beside this one may have a file `explorer-pages.ts` that exports its pages as `explorerPages`. Vite finds
// the files (`import.meta.glob`); without any the explorer has only this package's pages.
const packages: readonly ExplorerPages[] = Object.values(
  import.meta.glob<ExplorerPages>('../../../*/explorer-pages.ts', { eager: true, import: 'explorerPages' }),
);

// In the categories' order: the menu has the folders in the order of their first page.
const morePages = addOnCategories.flatMap(({ id, name }) =>
  packages
    .filter(({ category }) => addOnCategoryOf(category) === id)
    .flatMap(({ pages }) => pages.map((page) => ({ ...page, folder: name })))
);

// Of this package and of those beside it, by the pages' ids.
const examplePages: ExamplePages = Object.assign({}, own.examplePages, ...packages.map((each) => each.examplePages));
const pageOverviews: PageOverviews = Object.assign(
  {},
  own.pageOverviews,
  ...packages.map((each) => each.pageOverviews),
);
