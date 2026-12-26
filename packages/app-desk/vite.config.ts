import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { defaultClientConditions } from 'vite';
import { defineConfig } from 'vitest/config';

// The apps that are developed with the shell: the folders of `apps/`.
const apps = readdirSync(join(import.meta.dirname, 'apps'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

export default defineConfig({
  // picoui is read from its source, not from `dist/`.
  resolve: { conditions: ['source', ...defaultClientConditions] },
  // Not Vite's default port: pico:apps may run beside it.
  server: { port: 5180 },
  build: {
    target: 'es2024',
    cssTarget: 'esnext',
    rolldownOptions: {
      // The shell, and each app as a module of its own, which the shell loads by its URL (`apps/notes.js`): a
      // name without a hash, as the catalog keeps it. What they share (Lit, picoui) is in the page once.
      input: {
        index: join(import.meta.dirname, 'index.html'),
        ...Object.fromEntries(apps.map((app) => [`apps/${app}`, join(import.meta.dirname, 'apps', app, 'index.ts')])),
      },
      // An app's module keeps its exports (`manifest`, `element`, …): nothing of the build imports them.
      preserveEntrySignatures: 'exports-only',
      output: {
        entryFileNames: (chunk) => (chunk.name.startsWith('apps/') ? '[name].js' : 'assets/[name]-[hash].js'),
      },
    },
  },
  test: {
    environment: 'node',
    // The whole shell in Chromium, driven by Playwright: its own page, with real URLs, on the backend in memory.
    include: ['src/test/**/*.browser.test.ts'],
  },
});
