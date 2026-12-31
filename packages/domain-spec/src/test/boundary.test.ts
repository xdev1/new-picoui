import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

const main = resolve(import.meta.dirname, '../main');

// A backend's entry, a folder each, with the one library it may import.
const adapters: Readonly<Record<string, string>> = { supabase: '@supabase/supabase-js' };

const files = readdirSync(main, { recursive: true, encoding: 'utf8' }).filter((file) => /\.tsx?$/.test(file));

const imports = files.flatMap((file) =>
  [...readFileSync(join(main, file), 'utf8').matchAll(/^(?:import|export)[^;']*'([^']+)';/gm)]
    .map(([, specifier = '']) => ({ file, folder: file.split('/')[0] ?? '', specifier }))
);

it('imports nothing but its own files: no library, no picoui; a backend\'s entry its one library', () => {
  const outside = imports
    .filter(({ specifier }) => !/^\.\.?\//.test(specifier))
    .filter(({ folder, specifier }) => adapters[folder] !== specifier)
    .map(({ file, specifier }) => `${file}: ${specifier}`);

  expect(files.length).toBeGreaterThan(0);
  expect(imports.some(({ specifier }) => specifier === adapters['supabase'])).toBe(true);
  expect(outside).toEqual([]);
});

it('has no entry that imports a backend\'s', () => {
  const inwards = imports
    .filter(({ folder, specifier }) =>
      Object.keys(adapters).some((adapter) => folder !== adapter && specifier.startsWith(`../${adapter}/`))
    )
    .map(({ file, specifier }) => `${file}: ${specifier}`);

  expect(inwards).toEqual([]);
});
