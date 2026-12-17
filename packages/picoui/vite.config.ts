import { readFileSync } from 'node:fs';
import { tanstackRouterGenerator } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import vue from '@vitejs/plugin-vue';
import { playwright } from '@vitest/browser-playwright';
import type { Plugin } from 'vite';
import { defaultClientConditions } from 'vite';
import { defineConfig } from 'vitest/config';

import { writeExamples } from './scripts/examples.js';

// `vite` serves the demo (index.html), `vite build` builds the library: the main entry (src/main/index.ts), the
// React and the Vue wrappers (src/main/react/index.ts, src/main/vue/index.ts: the subpaths `@local/picoui/react` and
// `/vue`), the themes, and the registering entries
// (`@local/picoui/all`, `@local/picoui/<element>`), and the file upload's three (`@local/picoui/file-upload`,
// `/file-upload/react`, `/file-upload/themes`) and the date picker's (`@local/picoui/date-picker`). React and
// Vue stay outside the build.
// The demo's app with file-based routes (TanStack Router): its `routes/` and its `tsr.config.json`, which both the
// CLI (`npm run routes`, before the typecheck) and this plugin read, so both generate the same tree. Only the
// generator, before React's plugin: the full plugin adds HMR code to each route file.
const ROUTED_APP = './src/demo/react/board-manager';

const routes = JSON.parse(readFileSync(`${ROUTED_APP}/tsr.config.json`, 'utf8')) as {
  routesDirectory: string;
  generatedRouteTree: string;
};

// The demo's pages written in Markdown: their modules again (`npm run examples`) when one changes, so the running demo
// shows it. A mistake in one is logged, not the end of the server.
const examples: Plugin = {
  name: 'examples',
  configureServer(server) {
    server.watcher.on('all', (_event, path) => {
      if (!path.endsWith('.md')) {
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

const config = defineConfig({
  // The package's own name (`@local/picoui/react`, in the demo's examples) is its source, not `dist/`: as for `tsc`
  // (`customConditions`).
  resolve: { conditions: ['source', ...defaultClientConditions] },
  // The decorators of the demo's Angular guide: no browser has them yet, and Oxc lowers only this form.
  oxc: { decorator: { legacy: true } },
  plugins: [
    tanstackRouterGenerator({
      ...routes,
      target: 'react',
      routesDirectory: `${ROUTED_APP}/${routes.routesDirectory}`,
      generatedRouteTree: `${ROUTED_APP}/${routes.generatedRouteTree}`,
    }),
    react(),
    // The demo's Vue examples; `app-…`: an app's own custom element in one.
    vue({ template: { compilerOptions: { isCustomElement: (tag) => tag.startsWith('app-') } } }),
    examples,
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
        themes: 'src/main/themes/index.ts',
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
        'checkbox': 'src/main/ui/checkbox.ts',
        'switch': 'src/main/ui/switch.ts',
        'checkbox-group': 'src/main/ui/checkbox-group.ts',
        'radio-group': 'src/main/ui/radio-group.ts',
        'badge': 'src/main/ui/badge.ts',
        'button': 'src/main/ui/button.ts',
        'menu-button': 'src/main/ui/menu-button.ts',
        'context-menu': 'src/main/ui/context-menu.ts',
        'data-table': 'src/main/ui/data-table.ts',
        'ui-file-upload': 'src/main/ui/file-upload.ts',
        'upload-manager': 'src/main/ui/upload-manager.ts',
        'form-layout': 'src/main/ui/form-layout.ts',
        'form-section': 'src/main/ui/form-section.ts',
        'status-view': 'src/main/ui/status-view.ts',
        login: 'src/main/ui/login.ts',
        'nav-tree': 'src/main/ui/nav-tree.ts',
        'top-bar': 'src/main/ui/top-bar.ts',
        cockpit: 'src/main/ui/cockpit.ts',
        'app-frame': 'src/main/ui/app-frame.ts',
        'page-header': 'src/main/ui/page-header.ts',
        'tabs': 'src/main/ui/tabs.ts',
        'tree-view': 'src/main/ui/tree-view.ts',
        'app-root': 'src/main/ui/app-root.ts',
        'file-upload': 'src/main/components/file-upload/index.ts',
        'file-upload-react': 'src/main/components/file-upload/react/index.ts',
        'file-upload-themes': 'src/main/components/file-upload/themes/index.ts',
        'date-picker': 'src/main/components/date-field/date-picker/index.ts',
      },
      formats: ['es'],
    },
    rolldownOptions: {
      external: [/^react($|\/)/, /^react-dom($|\/)/, /^vue($|\/)/, /^@local\//],
    },
  },
  test: {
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
