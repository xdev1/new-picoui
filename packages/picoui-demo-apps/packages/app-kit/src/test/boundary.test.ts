import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const main = resolve(import.meta.dirname, '../main');
const react = join(main, 'react');

type Import = { readonly file: string; readonly specifier: string; readonly isType: boolean };

// What they may load; only the entries of the stacks do.
const libraries = ['zod', '@tanstack/query-core', 'picoui', 'picoui/internal'];

const isInside = (folder: string, path: string) => !relative(folder, path).startsWith('..');

// What the files outside `react/` import or export from.
const imports: readonly Import[] = readdirSync(main, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file) && !isInside(react, join(main, file)))
  .flatMap((file) =>
    [...readFileSync(join(main, file), 'utf8').matchAll(/^(?:import|export)( type)?[^;']*'([^']+)';/gm)]
      .map(([, type, specifier = '']) => ({ file, specifier, isType: type !== undefined }))
  );

// The libraries the entry `app-kit` loads: every module it reaches by an import of a value.
function loadedBy(entry: string): readonly string[] {
  const seen = new Set<string>();
  const loaded = new Set<string>();

  const visit = (file: string) => {
    seen.add(file);

    for (const { specifier, isType } of imports.filter((each) => each.file === file)) {
      const next = join(dirname(file), specifier).replace(/\.js$/, '.ts');

      if (isType) {
        continue;
      }

      if (!specifier.startsWith('.')) {
        loaded.add(specifier);
      } else if (!seen.has(next)) {
        visit(next);
      }
    }
  };

  visit(entry);
  expect(seen.size).toBeGreaterThan(5);

  return [...loaded];
}

describe('app-kit without React', () => {
  it('imports nothing of `react/`, and of the libraries only those without a framework', () => {
    const wrong = imports.filter(({ file, specifier }) =>
      specifier.startsWith('.')
        ? isInside(react, resolve(main, dirname(file), specifier))
        : !libraries.includes(specifier)
    );

    expect(wrong).toEqual([]);
  });

  it('loads no library', () => {
    expect(loadedBy('index.ts')).toEqual([]);
  });
});
