import react from '@vitejs/plugin-react';
import vue from '@vitejs/plugin-vue';
import { defaultClientConditions, defineConfig } from 'vite';

import { compressCssPlugin } from './scripts/compress-css.js';

// The explorer as a static site (`npm run build:explorer`), for a server of files only: `index.html` with all it
// loads, into `dist-explorer/` or the folder of `--outDir`, for the folder of `--base`. Without the development
// server's parts: its home has no statistics there. `vite.config.ts` builds the library.
const config = defineConfig({
  // As in `vite.config.ts`.
  resolve: { conditions: ['source', ...defaultClientConditions] },
  plugins: [
    react(),
    vue({ template: { compilerOptions: { isCustomElement: (tag) => tag.startsWith('app-') } } }),
    compressCssPlugin(),
  ],
  build: {
    target: 'es2024',
    cssTarget: 'esnext',
    outDir: 'dist-explorer',
  },
});

export default config;
