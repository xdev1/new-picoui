import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { expect, it } from 'vitest';

const mainFolder = join(import.meta.dirname, '../../main');
const elementsFolder = join(mainFolder, 'api/elements');

// The entries that export the API's types: the main one, React's, Vue's and Lit's.
const entries = ['index.ts', 'react/index.ts', 'vue/index.ts', 'lit/index.ts'];

const namesOf = (list: string) =>
  list
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name !== '');

// The types a file exports: its own `export type { … }` lists, and all of a file it exports whole.
const exportedTypes = (file: string): Set<string> => {
  const source = readFileSync(file, 'utf8');
  const names = new Set<string>();

  for (const [, list] of source.matchAll(/^export type \{([^}]*)\}/gm)) {
    for (const name of namesOf(list!)) {
      names.add(name);
    }
  }

  for (const [, module] of source.matchAll(/^export type \* from '([^']+)';/gm)) {
    for (const name of exportedTypes(join(dirname(file), module!.replace(/\.js$/, '.ts')))) {
      names.add(name);
    }
  }

  return names;
};

// An element's types are in its declaration file, which no entry exports whole (its declared class
// would clash with the element's class): each entry names them (`CONVENTIONS.md`, "TypeScript").
it('every entry exports the types of the elements\' declaration files', () => {
  const declared = readdirSync(elementsFolder, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('-element.ts'))
    .flatMap((file) =>
      [...exportedTypes(join(elementsFolder, file))]
        .filter((name) => !name.endsWith('Element'))
        .map((name) => ({ file, name }))
    );

  const missing = entries.flatMap((entry) => {
    const exported = exportedTypes(join(mainFolder, entry));

    return declared.filter(({ name }) => !exported.has(name)).map(({ file, name }) => `${entry}: ${name} (${file})`);
  });

  expect(declared.length).toBeGreaterThan(50);
  expect(missing).toEqual([]);
});
