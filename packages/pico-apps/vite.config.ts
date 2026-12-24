import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin, ViteDevServer } from 'vite';
import { defaultClientConditions } from 'vite';
import { defineConfig } from 'vitest/config';

import type { DevServer } from './src/server/dev-server.js';

const types = { js: 'text/javascript', svg: 'image/svg+xml' } as const;

// While developing: the apps with a build of their own at their URLs (`/apps/<id>/index.js`), as a server has them. A
// file that is not there is a 404, not the shell's page like every other path.
const separateApps: Plugin = {
  name: 'separate-apps',
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      const { pathname } = new URL(request.url ?? '/', 'http://localhost');

      if (!pathname.startsWith('/apps/')) {
        next();
        return;
      }

      const [, app, file, type] = /^\/apps\/([a-z][a-z0-9-]*)\/([\w.-]+\.(js|svg))$/.exec(pathname) ?? [];

      try {
        const content = readFileSync(join(import.meta.dirname, 'packages', app ?? '', 'dist', file ?? ''));

        response.setHeader('Content-Type', types[type as keyof typeof types]);
        response.setHeader('Cache-Control', 'no-store');
        response.end(content);
      } catch {
        response.statusCode = 404;
        response.end();
      }
    });
  },
};

// While developing: the server's API, in the same process. It starts with the first request, and again with the first one
// after a change of its code. The data stays; its folder is `PICO_APPS_DATA`, else `.generated/data`.
const api: Plugin = {
  name: 'api',
  apply: 'serve',
  configureServer(vite) {
    let running: Promise<DevServer> | undefined;

    const stop = () => {
      void running?.then((server) => server.close(), () => {});
      running = undefined;
    };

    vite.middlewares.use((request, response, next) => {
      if (!request.url?.startsWith('/api/')) {
        next();
        return;
      }

      running ??= startDevServer(vite);
      running.then((server) => server.answer(request, response)).catch(next);
    });

    vite.watcher.on('change', (file) => {
      if (file.includes('/src/server/')) {
        stop();
      }
    });
    vite.httpServer?.on('close', stop);
  },
};

async function startDevServer(vite: ViteDevServer): Promise<DevServer> {
  const { startDevServer: start } = await vite.ssrLoadModule('/src/server/dev-server.ts');

  return start(process.env['PICO_APPS_DATA'] ?? join(import.meta.dirname, '.generated/data'));
}

export default defineConfig({
  // picoui is read from its source, not from `dist/`.
  resolve: { conditions: ['source', ...defaultClientConditions] },
  plugins: [separateApps, api],
  build: {
    outDir: 'dist/client',
    target: 'es2024',
    cssTarget: 'esnext',
  },
  test: {
    environment: 'node',
    projects: [
      { extends: true, test: { name: 'server', include: ['src/test/**/*.server.test.ts'] } },
      // The whole shell in Chromium, driven by Playwright: its own page, with real URLs.
      { extends: true, test: { name: 'browser', include: ['src/test/**/*.browser.test.ts'] } },
    ],
  },
});
