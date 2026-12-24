import { examplePages, pageOverviews } from './.generated/examples/pages.js';
import './src/explorer/register.js';

export { explorerPages };

const iconOf = (path: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'><path d='${path}'/></svg>`,
    )
  }")`;

// The pages of this package, for picoui's explorer: it looks for a file of this name in every folder beside its own, and
// makes the modules of their Markdown (`npm run examples`). The shape: `ExplorerPages` of
// `packages/picoui/src/explorer/explorer-pages.ts`.
const explorerPages = {
  category: 'editors',
  pages: [
    {
      id: 'rich-text-editor',
      title: 'Rich text editor',
      description: 'Formatted text in a form, on the editor Tiptap, with the package pico-tiptap',
      icon: iconOf('M4 5h16M4 10h9M4 15h6M4 20h5M14 20l.7-3 5-5a1.6 1.6 0 0 1 2.3 2.3l-5 5z'),
    },
    {
      id: 'block-editor',
      title: 'Block editor',
      description: 'A page of blocks to move and change, on the editor Tiptap, with the package pico-tiptap',
      icon: iconOf('M9 4h11v4h-11zM9 11h11v3h-11zM9 17h7v3h-7zM4 5v.01M4 12v.01M4 18v.01'),
    },
  ],
  examplePages,
  pageOverviews,
};
