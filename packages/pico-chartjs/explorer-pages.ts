import { examplePages, pageOverviews } from './.generated/examples/pages.js';
import './src/explorer/charts/charts.css';

export { explorerPages };

const svg =
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'><path d='M4 20h16M6 16v-5M10.5 16V6M15 16v-7M19 16v-3'/></svg>`;
const icon = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// The pages of this package, for picoui's explorer: it looks for a file of this name in every folder beside its own, and
// makes the modules of their Markdown (`npm run examples`). The shape: `ExplorerPages` of
// `packages/picoui/src/explorer/explorer-pages.ts`.
const explorerPages = {
  category: 'visualization',
  pages: [
    {
      id: 'charts',
      title: 'Charts',
      description: 'The charts of Chart.js in the theme, with the package pico-chartjs',
      icon,
    },
  ],
  examplePages,
  pageOverviews,
};
