// Lines of code per part of the project (`npm run loc`), a table each for the library, its components, the board
// demo's apps and the whole project (with the apps' kit as a part of its own). With `--files`, one row per file (`npm run loc:files`).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import sloc from 'sloc';

type Row = { name: string; files: number; source: number; comment: number; total: number };

// The explorer's whole apps, each in a folder of its own, in the package beside this one (without it, no rows of them).
const apps = [
  { name: 'board manager', path: '../picoui-demo-apps/src/main/board-manager/' },
  { name: 'file center', path: '../picoui-demo-apps/src/main/file-center/' },
  { name: 'organizer', path: '../picoui-demo-apps/src/main/organizer/' },
  { name: 'time tracker', path: '../picoui-demo-apps/src/main/time-tracker/' },
] as const;

const APP_KIT = '../picoui-demo-apps/src/main/kit/';

// The parts, in order. Every file belongs to the first part that matches it.
const parts = [
  { name: 'tests', matches: (path: string) => path.startsWith('src/test/') },
  ...apps.map((app) => ({ name: app.name, matches: (path: string) => path.startsWith(app.path) })),
  { name: 'app kit', matches: (path: string) => path.startsWith(APP_KIT) },
  { name: 'explorer', matches: (path: string) => path.startsWith('src/explorer/') },
  { name: 'api', matches: (path: string) => path.startsWith('src/main/api/') || path === 'src/main/index.ts' },
  { name: 'combo', matches: (path: string) => path.startsWith('src/main/components/shared/combo/') },
  { name: 'menu', matches: (path: string) => path.startsWith('src/main/components/shared/menu/') },
  { name: 'shared (components)', matches: (path: string) => path.startsWith('src/main/components/shared/') },
  { name: 'date picker', matches: (path: string) => path.startsWith('src/main/components/shared/date-picker/') },
  { name: 'file picker', matches: (path: string) => path.startsWith('src/main/components/file-picker/') },
  { name: 'file upload', matches: (path: string) => path.startsWith('src/main/components/file-upload/') },
  { name: 'other components', matches: (path: string) => path.startsWith('src/main/components/') },
  {
    name: 'texts, themes',
    matches: (path: string) => path.startsWith('src/main/texts/') || path.startsWith('src/main/themes/'),
  },
  { name: 'registered (ui-*)', matches: (path: string) => path.startsWith('src/main/ui/') },
  { name: 'react', matches: (path: string) => path.startsWith('src/main/react/') },
  { name: 'vue', matches: (path: string) => path.startsWith('src/main/vue/') },
  { name: 'lit', matches: (path: string) => path.startsWith('src/main/lit/') },
  { name: 'react, vue, lit (shared)', matches: (path: string) => path.startsWith('src/main/wrappers/') },
];

const notLibrary: readonly string[] = ['tests', ...apps.map((app) => app.name), 'app kit', 'explorer', 'other'];

const files = ['src', '../picoui-demo-apps/src']
  .filter((folder) => existsSync(folder))
  .flatMap((folder) => readdirSync(folder, { recursive: true, encoding: 'utf8' }).map((path) => join(folder, path)))
  // `extensions` is typed as its own names; any extension is checked against it.
  .filter((path) => (sloc.extensions as readonly string[]).includes(extname(path).slice(1)))
  .sort();

const stats = files.map((path) => ({ path, ...sloc(readFileSync(path, 'utf8'), extname(path).slice(1)) }));

const sum = (name: string, items: typeof stats): Row => ({
  name,
  files: items.length,
  source: items.reduce((total, item) => total + item.source, 0),
  comment: items.reduce((total, item) => total + item.comment, 0),
  total: items.reduce((total, item) => total + item.total, 0),
});

const partOf = (path: string) => parts.find((part) => part.matches(path))?.name ?? 'other';

const library = stats.filter((item) => !notLibrary.includes(partOf(item.path)));

const partRow = (name: string) => sum(name, stats.filter((item) => partOf(item.path) === name));

const table = (items: readonly Row[]) =>
  console.table(
    Object.fromEntries(
      items.map((row) => [row.name, { files: row.files, source: row.source, comment: row.comment, total: row.total }]),
    ),
  );

if (process.argv.includes('--files')) {
  table([...stats.map((item) => sum(item.path, [item])), sum('all', stats)]);
}

const COMPONENTS = 'src/main/components/';

// A folder with a part of its own inside: `shared/combo`, `shared/date-picker`.
const nested = ['shared'];

// The component a file belongs to: its folder below `components/`; one level deeper where the folder holds parts of
// their own (the rest of it under the folder's name).
function componentOf(path: string): string {
  const [folder = '', sub, ...rest] = path.slice(COMPONENTS.length).split('/');

  return nested.includes(folder) && sub !== undefined && rest.length > 0 ? `${folder}/${sub}` : folder;
}

if (!process.argv.includes('--files')) {
  // The library by its parts.
  table([
    ...parts.filter((part) => !notLibrary.includes(part.name)).map((part) => partRow(part.name)),
    sum(
      'library without react, vue and lit',
      library.filter((item) => !['react', 'vue', 'lit', 'react, vue, lit (shared)'].includes(partOf(item.path))),
    ),
    sum('library', library),
  ].filter((row) => row.files > 0));

  // The library's code per component (without its API types and React wrapper).
  const components = stats.filter((item) => item.path.startsWith(COMPONENTS));
  const names = [...new Set(components.map((item) => componentOf(item.path)))].sort();

  table([
    ...names.map((name) => sum(name, components.filter((item) => componentOf(item.path) === name))),
    sum('all components', components),
  ]);

  // An app without its fake server (`infra/`: no part of the app's client), and that server.
  const appParts = apps.filter((app) => existsSync(app.path)).map((app) => {
    const all = stats.filter((item) => item.path.startsWith(app.path));
    const isInfra = (path: string) => path.startsWith(`${app.path}infra/`);

    return {
      ...app,
      all,
      client: all.filter((item) => !isInfra(item.path)),
      infra: all.filter((item) => isInfra(item.path)),
    };
  });

  // Each app by its folders, its fake server on its own.
  for (const { name, path, all, client, infra } of appParts) {
    const folders = [...new Set(client.map((item) => item.path.slice(path.length).split('/')[0] ?? ''))].sort();

    table([
      ...folders.map((folder) => sum(folder, client.filter((item) => item.path.startsWith(`${path}${folder}/`)))),
      sum(`${name} (without infra)`, client),
      sum('infra', infra),
      sum(name, all),
    ]);
  }

  // The whole project.
  table([
    sum('library', library),
    partRow('tests'),
    partRow('explorer'),
    ...appParts.flatMap(({ name, client, infra }) => [
      sum(`${name} (without infra)`, client),
      sum(`${name} infra`, infra),
    ]),
    partRow('app kit'),
    partRow('other'),
    sum('all', stats),
  ].filter((row) => row.files > 0));
}
