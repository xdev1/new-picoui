import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const main = resolve(import.meta.dirname, '../main');
const react = join(main, 'react');
const vanilla = join(main, 'vanilla');

type Import = { readonly file: string; readonly specifier: string; readonly isType: boolean };

// What they may load.
const libraries = ['zod', '@tanstack/query-core', 'picoui', 'picoui/internal'];

const isInside = (folder: string, path: string) => !relative(folder, path).startsWith('..');

// What the files outside `react/` import or export from, and those in it.
const importsOf = (isPart: (file: string) => boolean): readonly Import[] =>
  readdirSync(main, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && isPart(file))
    .flatMap((file) =>
      [...readFileSync(join(main, file), 'utf8').matchAll(/^(?:import|export)( type)?[^;']*'([^']+)';/gm)]
        .map(([, type, specifier = '']) => ({ file, specifier, isType: type !== undefined }))
    );

const imports = importsOf((file) => !isInside(react, join(main, file)));

const leadsInto = (folder: string, { file, specifier }: Import) =>
  specifier.startsWith('.') && isInside(folder, resolve(main, dirname(file), specifier));

// The libraries a module loads: every module it reaches by an import of a value.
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

  return [...loaded];
}

describe('app-kit without React', () => {
  it('imports nothing of `react/`, and of the libraries only those without a framework', () => {
    const wrong = imports.filter((each) =>
      each.specifier.startsWith('.') ? leadsInto(react, each) : !libraries.includes(each.specifier)
    );

    expect(wrong).toEqual([]);
  });

  it('has its own views only in `vanilla/`, which nothing but the entry uses', () => {
    const wrong = importsOf((file) => !isInside(vanilla, join(main, file)) && file !== 'index.ts')
      .filter((each) => leadsInto(vanilla, each));

    expect(wrong).toEqual([]);
  });

  it('loads no library for the business and the backend in memory', () => {
    expect(loadedBy('dsl/domain.ts')).toEqual([]);
    expect(loadedBy('data/in-memory.ts')).toEqual([]);
    expect(loadedBy('index.ts')).toContain('zod');
  });
});
