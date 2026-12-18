import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The date picker stays a folder of its own: it imports nothing outside itself and no library, and the rest of the
// package reaches it only through its `index.ts`. So a copy of the folder is all it takes to use it elsewhere.
const main = resolve(import.meta.dirname, '../../../../main');
const picker = join(main, 'components/shared/date-picker');
const pickerIndex = join(picker, 'index.js');

function sourcesOf(folder: string): string[] {
  return readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file))
    .map((file) => join(folder, file));
}

// What a file imports or exports from: the texts after `from` and `import`.
function specifiersOf(file: string): string[] {
  const source = readFileSync(file, 'utf8');

  return [...source.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map(([, specifier = '']) => specifier);
}

const isOutside = (path: string) => relative(picker, path).startsWith('..');

describe('the date picker\'s boundary', () => {
  it('has source files', () => {
    expect(sourcesOf(picker).length).toBeGreaterThan(20);
  });

  it('imports nothing outside its folder, and no library', () => {
    const outside = sourcesOf(picker).flatMap((file) =>
      specifiersOf(file)
        .filter((specifier) => !specifier.startsWith('.') || isOutside(resolve(dirname(file), specifier)))
        .map((specifier) => `${relative(main, file)}: ${specifier}`)
    );

    expect(outside).toEqual([]);
  });

  it('is imported only through its index', () => {
    const inside = sourcesOf(main)
      .filter(isOutside)
      .flatMap((file) =>
        specifiersOf(file)
          .filter((specifier) => specifier.startsWith('.'))
          .map((specifier) => resolve(dirname(file), specifier))
          .filter((path) => !isOutside(path) && path !== pickerIndex)
          .map((path) => `${relative(main, file)}: ${relative(main, path)}`)
      );

    expect(inside).toEqual([]);
  });
});
