import { join } from 'node:path';
import react from '@vitejs/plugin-react';
import vue from '@vitejs/plugin-vue';
import { playwright } from '@vitest/browser-playwright';
import type { Plugin } from 'vite';
import { defaultClientConditions } from 'vite';
import { defineConfig } from 'vitest/config';

import { compressCssPlugin } from './scripts/compress-css.js';
import { pagePackagesOf, writeExamples } from './scripts/examples.js';
import { shownStatistics } from './scripts/stats.js';

// `vite` serves the explorer (index.html), `vite build` builds the library: the main entry (src/main/index.ts), the
// React and the Vue wrappers and the entry for Lit (src/main/react/index.ts, src/main/vue/index.ts,
// src/main/lit/index.ts: the subpaths `picoui/react`, `/vue` and `/lit`), the themes, and the registering entries
// (`picoui/all`, `picoui/<element>`). React, Vue and Lit stay outside the build.

// A file of the API, which the explorer's home shows as it is.
const apiFile = /[\\/]src[\\/]main[\\/](?:react[\\/]|vue[\\/])?api[\\/].*\.ts$/;

// A master of the texts, whose functions the explorer's home shows as they are.
const textsFile = /[\\/]texts[\\/]en\.ts$/;

// The explorer's pages written in Markdown (also the docs' it shows), the API's files and the texts' masters: their modules again (`npm run examples`) when one
// changes, so the running explorer shows it. A mistake in one is logged, not the end of the server.
const examples: Plugin = {
  name: 'examples',
  configureServer(server) {
    // Outside this package's folder, so not watched by itself.
    server.watcher.add(pagePackagesOf(import.meta.dirname).map((folder) => join(folder, 'src/explorer')));

    server.watcher.on('all', (_event, path) => {
      if (!path.endsWith('.md') && !path.endsWith('.mdx') && !apiFile.test(path) && !textsFile.test(path)) {
        return;
      }

      try {
        writeExamples(import.meta.dirname);
      } catch (error) {
        server.config.logger.error(String(error), { timestamp: true });
      }
    });
  },
};

// The project's statistics for the explorer's home: the file of `npm run stats` as JSON while it is up to date,
// else (none written, or a source file changed since) what is counted at once from the sources as they are.
const statistics: Plugin = {
  name: 'stats',
  configureServer(server) {
    server.middlewares.use('/__stats', (_request, response) => {
      response.setHeader('Content-Type', 'application/json');
      response.setHeader('Cache-Control', 'no-store');
      response.end(shownStatistics(import.meta.dirname) ?? 'null');
    });
  },
};

const config = defineConfig({
  // The package's own name (`picoui/react`, in the explorer's examples) is its source, not `dist/`: as for `tsc`
  // (`customConditions`).
  resolve: { conditions: ['source', ...defaultClientConditions] },
  plugins: [
    react(),
    // The explorer's Vue examples; `app-…`: an app's own custom element in one.
    vue({ template: { compilerOptions: { isCustomElement: (tag) => tag.startsWith('app-') } } }),
    examples,
    statistics,
    compressCssPlugin(),
  ],
  build: {
    // Only the latest Chrome, Edge, Firefox and Safari: modern CSS (e.g. `light-dark()`) stays as it is.
    target: 'es2024',
    cssTarget: 'esnext',
    lib: {
      entry: {
        index: 'src/main/index.ts',
        react: 'src/main/react/index.ts',
        vue: 'src/main/vue/index.ts',
        lit: 'src/main/lit/index.ts',
        themes: 'src/main/themes/index.ts',
        internal: 'src/main/internal/index.ts',
        'react/internal': 'src/main/react/internal.ts',
        'vue/internal': 'src/main/vue/internal.ts',
        'testing/jsdom': 'src/main/testing/jsdom.ts',
        all: 'src/main/ui/index.ts',
        'text-field': 'src/main/ui/text-field.ts',
        'textarea-field': 'src/main/ui/textarea-field.ts',
        'email-field': 'src/main/ui/email-field.ts',
        'password-field': 'src/main/ui/password-field.ts',
        'number-field': 'src/main/ui/number-field.ts',
        'select-field': 'src/main/ui/select-field.ts',
        'combo-field': 'src/main/ui/combo-field.ts',
        'autocomplete-field': 'src/main/ui/autocomplete-field.ts',
        'date-field': 'src/main/ui/date-field.ts',
        'date-picker': 'src/main/ui/date-picker.ts',
        'checkbox': 'src/main/ui/checkbox.ts',
        'switch': 'src/main/ui/switch.ts',
        'checkbox-group': 'src/main/ui/checkbox-group.ts',
        'radio-group': 'src/main/ui/radio-group.ts',
        'avatar': 'src/main/ui/avatar.ts',
        'badge': 'src/main/ui/badge.ts',
        'heading': 'src/main/ui/heading.ts',
        'text': 'src/main/ui/text.ts',
        'stack': 'src/main/ui/stack.ts',
        'cluster': 'src/main/ui/cluster.ts',
        'flank': 'src/main/ui/flank.ts',
        'grid': 'src/main/ui/grid.ts',
        'columns': 'src/main/ui/columns.ts',
        'center': 'src/main/ui/center.ts',
        'button': 'src/main/ui/button.ts',
        'menu-button': 'src/main/ui/menu-button.ts',
        'meter': 'src/main/ui/meter.ts',
        'sparkline': 'src/main/ui/sparkline.ts',
        'context-menu': 'src/main/ui/context-menu.ts',
        'card-button': 'src/main/ui/card-button.ts',
        'timeline': 'src/main/ui/timeline.ts',
        'tooltip': 'src/main/ui/tooltip.ts',
        'pagination': 'src/main/ui/pagination.ts',
        'popover': 'src/main/ui/popover.ts',
        'dialog': 'src/main/ui/dialog.ts',
        'link': 'src/main/ui/link.ts',
        'alert': 'src/main/ui/alert.ts',
        'breadcrumb': 'src/main/ui/breadcrumb.ts',
        'card': 'src/main/ui/card.ts',
        'description-list': 'src/main/ui/description-list.ts',
        'data-table': 'src/main/ui/data-table.ts',
        'file-picker': 'src/main/ui/file-picker.ts',
        'file-upload': 'src/main/ui/file-upload.ts',
        'form-actions': 'src/main/ui/form-actions.ts',
        'form-layout': 'src/main/ui/form-layout.ts',
        'form-section': 'src/main/ui/form-section.ts',
        'split-panel': 'src/main/ui/split-panel.ts',
        'status-view': 'src/main/ui/status-view.ts',
        'list-detail': 'src/main/ui/list-detail.ts',
        login: 'src/main/ui/login.ts',
        'nav-tree': 'src/main/ui/nav-tree.ts',
        'top-bar': 'src/main/ui/top-bar.ts',
        cockpit: 'src/main/ui/cockpit.ts',
        'app-frame': 'src/main/ui/app-frame.ts',
        'page-header': 'src/main/ui/page-header.ts',
        'tabs': 'src/main/ui/tabs.ts',
        'tree-view': 'src/main/ui/tree-view.ts',
        'event-calendar': 'src/main/ui/event-calendar.ts',
        'quick-search': 'src/main/ui/quick-search.ts',
        'app-root': 'src/main/ui/app-root.ts',
      },
      formats: ['es'],
    },
    rolldownOptions: {
      external: [/^react($|\/)/, /^react-dom($|\/)/, /^vue($|\/)/, /^lit($|\/)/, /^picoui($|\/)/],
    },
  },
  test: {
    // The tests' coverage of the library (`--coverage`; `npm run stats` measures it), all projects as one.
    coverage: {
      provider: 'v8',
      include: ['src/main/**/*.{ts,tsx}'],
      reporter: ['text-summary', 'json-summary', 'html'],
      reportsDirectory: '.generated/coverage',
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'jsdom',
          environment: 'jsdom',
          setupFiles: ['./src/test/setup.ts'],
          include: ['src/test/**/*.test.{ts,tsx}'],
          exclude: ['src/test/**/*.{browser,server}.test.{ts,tsx}'],
        },
      },
      // Server rendering: plain Node, without any DOM.
      {
        extends: true,
        test: {
          name: 'server',
          environment: 'node',
          include: ['src/test/**/*.server.test.{ts,tsx}'],
        },
      },
      // Form association: jsdom lacks it, so these tests run in a real Chromium.
      {
        extends: true,
        test: {
          name: 'browser',
          include: ['src/test/**/*.browser.test.{ts,tsx}'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            screenshotDirectory: '.generated/screenshots',
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});

export default config;
