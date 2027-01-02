// Lines of code per part of the project (`npm run loc`), a table each for the library, its components, the board
// package with demo apps (a row per folder of its `src/`) and the whole project. With `--files`, one row per file (`npm run loc:files`).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import sloc from 'sloc';

type Row = { name: string; files: number; source: number; comment: number; total: number };

// The packages beside this one that have demo apps, found like the explorer finds them: by their `demo-apps.ts`, which
// here must export `demoApps` (a file with only links to sites has no app of its own). As paths from this package.
function demoPackagesOf(root: string): string[] {
  return readdirSync(join(root, '..'))
    .filter((name) => {
      const file = join(root, '..', name, 'demo-apps.ts');

      return existsSync(file) && /export \{[^}]*\bdemoApps\b/.test(readFileSync(file, 'utf8'));
    })
    .sort()
    .map((name) => `../${name}`);
}

const demoPackages = demoPackagesOf('.').map((path) => ({ name: path.slice('../'.length), path: `${path}/src/` }));

// The parts, in order. Every file belongs to the first part that matches it.
const parts = [
  { name: 'tests', matches: (path: string) => path.startsWith('src/test/') },
  ...demoPackages.map(({ name, path: folder }) => ({ name, matches: (path: string) => path.startsWith(folder) })),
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

const notLibrary: readonly string[] = ['tests', ...demoPackages.map(({ name }) => name), 'explorer', 'other'];

const files = ['src', ...demoPackages.map(({ path }) => path)]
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

  // Each package with demo apps by the folders of its `src/` (of `src/main/`, where it has one).
  for (const { name, path } of demoPackages) {
    const all = stats.filter((item) => item.path.startsWith(path));
    const folderOf = (file: string) => {
      const [folder = '', ...rest] = file.slice(path.length).replace(/^main\//, '').split('/');

      return rest.length === 0 ? '(files)' : folder;
    };

    const folders = [...new Set(all.map((item) => folderOf(item.path)))].sort();

    table([
      ...folders.map((folder) => sum(folder, all.filter((item) => folderOf(item.path) === folder))),
      sum(name, all),
    ]);
  }

  // The whole project.
  table([
    sum('library', library),
    partRow('tests'),
    partRow('explorer'),
    ...demoPackages.map(({ name }) => partRow(name)),
    partRow('other'),
    sum('all', stats),
  ].filter((row) => row.files > 0));
}
