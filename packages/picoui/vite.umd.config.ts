import { defineConfig } from 'vite';

import { compressCssPlugin } from './scripts/compress-css.js';

// The library in one file for a page without a bundler (`npm run build:umd`): `dist/picoui.umd.js`, by a plain
// `<script>` the global `picoui`. A build of its own, after the main one: Vite builds no UMD from several entries.
const config = defineConfig({
  plugins: [compressCssPlugin()],
  build: {
    // As in `vite.config.ts`.
    target: 'es2024',
    cssTarget: 'esnext',
    // Beside the files of the main build.
    emptyOutDir: false,
    lib: {
      entry: 'src/main/umd.ts',
      formats: ['umd'],
      name: 'picoui',
      fileName: () => 'picoui.umd.js',
    },
  },
});

export default config;
