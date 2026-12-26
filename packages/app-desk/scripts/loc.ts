// Lines of code of App Desk (`npm run loc`): a table of the shell, one of the apps, and one of the whole package.
// With `--files`, one row per file (`npm run loc:files`).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import sloc from 'sloc';

type Row = { name: string; files: number; source: number; comment: number; total: number };

const APPS = 'apps/';
const FUNCTIONS = 'supabase/functions/';
const MIGRATIONS = 'supabase/migrations/';
const SHELL = 'src/main/';

// An app whose code is in another package, which its folder here only wraps (without that package, not counted).
const wrapped: Readonly<Record<string, string>> = {
  organizer: '../picoui-demo-apps/src/main/organizer/',
};

const files = ['src', 'apps', 'supabase', 'public', 'scripts', ...Object.values(wrapped)]
  .filter((folder) => existsSync(folder))
  .flatMap((folder) => readdirSync(folder, { recursive: true, encoding: 'utf8' }).map((path) => join(folder, path)))
  // `extensions` is typed as its own names; any extension is checked against it.
  .filter((path) => (sloc.extensions as readonly string[]).includes(extname(path).slice(1)))
  .sort();

const stats = files.map((path) => ({ path, ...sloc(readFileSync(path, 'utf8'), extname(path).slice(1)) }));

// The apps: the folders of `apps/`, the longest id first, so an id that starts with another app's wins over it.
const apps = readdirSync(APPS, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort((one, other) => other.length - one.length || one.localeCompare(other));

// A migration's and a function's name start with their app's id (`20261226480000_organizer_mail.sql`,
// `files-gateway`); in a migration's the hyphens are underscores. Any other is the shell's.
function appOf(path: string): string | undefined {
  if (path.startsWith(APPS)) {
    return path.slice(APPS.length).split('/')[0];
  }

  const wrapper = Object.keys(wrapped).find((app) => path.startsWith(wrapped[app] ?? ''));

  if (wrapper !== undefined) {
    return wrapper;
  }

  const name = path.startsWith(FUNCTIONS)
    ? path.slice(FUNCTIONS.length)
    : path.startsWith(MIGRATIONS)
    ? path.slice(MIGRATIONS.length).replace(/^\d+_/, '').replaceAll('_', '-')
    : undefined;

  return name === undefined
    ? undefined
    : apps.find((app) => name.startsWith(app) && /^([-./]|$)/.test(name.slice(app.length)));
}

// What a file is: an app's or the shell's client, or infra: what is behind the client (an Edge Function, a
// migration, a wrapped app's `infra/` folder with its made-up data); else the rest.
function kindOf(path: string): 'client' | 'function' | 'migration' | 'data' | 'other' {
  if (Object.values(wrapped).some((folder) => path.startsWith(`${folder}infra/`))) {
    return 'data';
  }

  if (path.startsWith(APPS) || path.startsWith(SHELL) || path.startsWith('../')) {
    return 'client';
  }

  return path.startsWith(FUNCTIONS) ? 'function' : path.startsWith(MIGRATIONS) ? 'migration' : 'other';
}

const sum = (name: string, items: typeof stats): Row => ({
  name,
  files: items.length,
  source: items.reduce((total, item) => total + item.source, 0),
  comment: items.reduce((total, item) => total + item.comment, 0),
  total: items.reduce((total, item) => total + item.total, 0),
});

const table = (items: readonly Row[]) =>
  console.table(
    Object.fromEntries(
      items.map((row) => [row.name, { files: row.files, source: row.source, comment: row.comment, total: row.total }]),
    ),
  );

const shell = stats.filter((item) => appOf(item.path) === undefined && kindOf(item.path) !== 'other');
const other = stats.filter((item) => appOf(item.path) === undefined && kindOf(item.path) === 'other');
const ofApp = (app: string) => stats.filter((item) => appOf(item.path) === app);
const ofKind = (items: typeof stats, kind: ReturnType<typeof kindOf>) =>
  items.filter((item) => kindOf(item.path) === kind);
const withoutInfra = (items: typeof stats) => ofKind(items, 'client');
const infraOf = (items: typeof stats) => items.filter((item) => kindOf(item.path) !== 'client');

if (process.argv.includes('--files')) {
  table([...stats.map((item) => sum(item.path, [item])), sum('all', stats)]);
} else {
  // The shell: its files, then its migrations.
  table([
    ...ofKind(shell, 'client').map((item) => sum(item.path.slice(SHELL.length), [item])),
    sum('shell (client)', ofKind(shell, 'client')),
    sum('migrations', ofKind(shell, 'migration')),
    sum('shell', shell),
  ]);

  // Each app without its infra and with it, and what the infra is made of.
  const names = [...apps].sort();
  const source = (items: typeof stats) => sum('', items).source;

  console.table(
    Object.fromEntries(
      [...names.map((app) => [app, ofApp(app)] as const), ['all apps', names.flatMap(ofApp)] as const].map((
        [name, items],
      ) => [
        name,
        {
          files: items.length,
          'without infra': source(withoutInfra(items)),
          functions: source(ofKind(items, 'function')),
          migrations: source(ofKind(items, 'migration')),
          'made-up data': source(ofKind(items, 'data')),
          infra: source(infraOf(items)),
          'with infra': source(items),
        },
      ]),
    ),
  );

  // The whole package.
  table([
    sum('shell', shell),
    ...names.flatMap((app) => [
      sum(`${app} (without infra)`, withoutInfra(ofApp(app))),
      sum(`${app} infra`, infraOf(ofApp(app))),
    ]),
    sum('all apps (without infra)', withoutInfra(names.flatMap(ofApp))),
    sum('all apps infra', infraOf(names.flatMap(ofApp))),
    sum('other', other),
    sum('all', stats),
  ].filter((row) => row.files > 0));
}
