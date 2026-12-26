// The site for GitHub Pages, a folder of files (`dist/pages/`): the explorer at its root and App Desk's demo, on
// its backend in the page's memory, in `app-desk/`.
// - `npm run build:pages` builds it. `-- --base /name/` names the folder the site is served in: a repository's
//   site is in a folder of the repository's name.
// - `npm run preview:pages` serves what was built as GitHub Pages does, to look at it before it is published;
//   with the same `--base`.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const SITE = join(ROOT, 'dist/pages');
const DESK_FOLDER = 'app-desk';
const DEFAULT_BASE = '/new-picoui/';
const PORT = 5190;

const [command, ...options] = process.argv.slice(2);
const given = options[options.indexOf('--base') + 1];
const base = options.includes('--base') && given !== undefined ? given : DEFAULT_BASE;
const deskBase = `${base}${DESK_FOLDER}/`;

if (!/^\/(?:[\w.-]+\/)*$/.test(base)) {
  throw new Error(`"${base}" is no base: a path that starts and ends with a slash, like ${DEFAULT_BASE}`);
}

// One of the packages' builds, into a folder of the site.
function build(workspace: string, script: string, folder: string, itsBase: string, env: Record<string, string> = {}) {
  execFileSync(
    'npm',
    ['run', script, '-w', workspace, '--', '--base', itsBase, '--outDir', join(SITE, folder), '--emptyOutDir'],
    { cwd: ROOT, stdio: 'inherit', env: { ...process.env, ...env } },
  );
}

function buildSite() {
  rmSync(SITE, { recursive: true, force: true });

  // The explorer's "Demo apps" lead to App Desk's demo beside it.
  build('picoui', 'build:explorer', '', base, { VITE_APP_DESK_URL: deskBase });
  build('app-desk', 'build', DESK_FOLDER, deskBase, { VITE_BACKEND: 'in-memory' });

  // GitHub Pages serves `404.html` for every path without a file. App Desk's paths are such ones
  // (`app-desk/acme/notes`), so that page is App Desk's own, which reads the path; any other unknown path leads
  // to the site's start.
  const elsewhere = `<script>if (!location.pathname.startsWith('${deskBase}')) location.replace('${base}');</script>`;
  const deskPage = readFileSync(join(SITE, DESK_FOLDER, 'index.html'), 'utf8');

  writeFileSync(join(SITE, '404.html'), deskPage.replace('<head>', `<head>\n    ${elsewhere}`));
  // No Jekyll: the files are served as they are.
  writeFileSync(join(SITE, '.nojekyll'), '');

  console.log(`\nThe site for ${base}: dist/pages/ (npm run preview:pages)`);
}

const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

function serveSite() {
  if (!existsSync(join(SITE, 'index.html'))) {
    throw new Error('Nothing built yet: npm run build:pages');
  }

  // The file of a URL's path: a folder's is its `index.html`; none outside the base or without a file.
  const fileOf = (pathname: string): string | undefined => {
    if (!pathname.startsWith(base)) {
      return undefined;
    }

    const path = join(SITE, normalize(decodeURIComponent(pathname.slice(base.length))));
    const file = existsSync(path) && statSync(path).isDirectory() ? join(path, 'index.html') : path;

    return file.startsWith(SITE) && existsSync(file) ? file : undefined;
  };

  createServer((request, response) => {
    const file = fileOf(new URL(request.url ?? '/', 'http://localhost').pathname);
    const served = file ?? join(SITE, '404.html');

    const contentType = contentTypes[extname(served)] ?? 'application/octet-stream';

    response.writeHead(file ? 200 : 404, { 'Content-Type': contentType });
    response.end(readFileSync(served));
  }).listen(PORT, () => console.log(`http://localhost:${PORT}${base}`));
}

if (command === 'build') {
  buildSite();
} else if (command === 'serve') {
  serveSite();
} else {
  throw new Error('Usage: node scripts/pages.ts build|serve [--base /name/]');
}
