import { examplePages, pageOverviews } from './.generated/examples/pages.js';
import './src/explorer/register.js';
import './src/explorer/upload-manager/upload-manager.css';

export { explorerPages };

const icon = `url("data:image/svg+xml,${
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'><path d='M12 19H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4l3 3h7a2 2 0 0 1 2 2v3M18 21v-6M15 17.5l3-3 3 3'/></svg>`,
  )
}")`;

// The page of this package, for picoui's explorer: it looks for a file of this name in every folder beside its own, and
// makes the modules of its Markdown (`npm run examples`). The shape: `ExplorerPages` of
// `packages/picoui/src/explorer/explorer-pages.ts`.
const explorerPages = {
  category: 'files',
  pages: [
    {
      id: 'upload-manager',
      title: 'Upload manager',
      description: 'The files of one place, e.g. the attachments of a record, with the package pico-upload-manager',
      icon,
      playground: () =>
        import('./src/explorer/upload-manager/playground/playground.js').then((module) => module.PagePlayground),
    },
  ],
  examplePages,
  pageOverviews,
};
