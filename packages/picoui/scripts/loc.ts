// Lines of code per part of the project (`npm run loc`). With `--files`, one row per file (`npm run loc:files`).
import { readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import sloc from 'sloc';

type Row = { name: string; files: number; source: number; comment: number; total: number };

// The parts, in order. Every file belongs to the first part that matches it.
const PARTS = [
  { name: 'tests', matches: (path: string) => path.startsWith('src/test/') },
  { name: 'demo', matches: (path: string) => path.startsWith('src/demo/') },
  { name: 'api', matches: (path: string) => path.startsWith('src/main/api/') || path === 'src/main/index.ts' },
  { name: 'combo', matches: (path: string) => path.startsWith('src/main/components/shared/combo/') },
  { name: 'menu', matches: (path: string) => path.startsWith('src/main/components/shared/menu/') },
  { name: 'shared (components)', matches: (path: string) => path.startsWith('src/main/components/shared/') },
  { name: 'date picker', matches: (path: string) => path.startsWith('src/main/components/date-field/date-picker/') },
  { name: 'file upload', matches: (path: string) => path.startsWith('src/main/components/file-upload/') },
  { name: 'other components', matches: (path: string) => path.startsWith('src/main/components/') },
  {
    name: 'texts, themes',
    matches: (path: string) => path.startsWith('src/main/texts/') || path.startsWith('src/main/themes/'),
  },
  { name: 'registered (ui-*)', matches: (path: string) => path.startsWith('src/main/ui/') },
  { name: 'react', matches: (path: string) => path.startsWith('src/main/react/') },
] as const;

const NOT_LIBRARY = ['tests', 'demo', 'other'];

const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .map((path) => join('src', path))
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

const partOf = (path: string) => PARTS.find((part) => part.matches(path))?.name ?? 'other';

const library = stats.filter((item) => !NOT_LIBRARY.includes(partOf(item.path)));

const rows = process.argv.includes('--files')
  ? [...stats.map((item) => sum(item.path, [item])), sum('all', stats)]
  : [
    ...PARTS.map((part) => sum(part.name, stats.filter((item) => partOf(item.path) === part.name))),
    sum('other', stats.filter((item) => partOf(item.path) === 'other')),
    sum('library (without tests and demo)', library),
    sum('library without react', library.filter((item) => partOf(item.path) !== 'react')),
    sum('all', stats),
  ].filter((row) => row.files > 0);

const table = (items: readonly Row[]) =>
  console.table(
    Object.fromEntries(
      items.map((row) => [row.name, { files: row.files, source: row.source, comment: row.comment, total: row.total }]),
    ),
  );

table(rows);

const COMPONENTS = 'src/main/components/';

// A folder with a part of its own inside: `shared/combo`, `date-field/date-picker`.
const NESTED = ['shared', 'date-field'];

// The component a file belongs to: its folder below `components/`; one level deeper where the folder holds parts of
// their own (the rest of it under the folder's name).
function componentOf(path: string): string {
  const [folder = '', sub, ...rest] = path.slice(COMPONENTS.length).split('/');

  return NESTED.includes(folder) && sub !== undefined && rest.length > 0 ? `${folder}/${sub}` : folder;
}

// A second table: the library's code per component (without its tests, demo, API types and React wrapper).
if (!process.argv.includes('--files')) {
  const components = stats.filter((item) => item.path.startsWith(COMPONENTS));
  const names = [...new Set(components.map((item) => componentOf(item.path)))].sort();

  table([
    ...names.map((name) => sum(name, components.filter((item) => componentOf(item.path) === name))),
    sum('all components', components),
  ]);
}
