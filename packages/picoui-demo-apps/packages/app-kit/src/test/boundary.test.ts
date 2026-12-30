import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { expect, it } from 'vitest';

const main = resolve(import.meta.dirname, '../main');
const react = join(main, 'react');

// What the models of the views may load.
const libraries = ['domain-spec', 'domain-spec/reading', 'zod', '@tanstack/query-core', 'picoui', 'picoui/internal'];

const isInside = (folder: string, path: string) => !relative(folder, path).startsWith('..');

it('has React only in `react/`: the models of the views import nothing of it', () => {
  const imports = readdirSync(main, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !isInside(react, join(main, file)) && file !== 'index.ts')
    .flatMap((file) =>
      [...readFileSync(join(main, file), 'utf8').matchAll(/^(?:import|export)[^;']*'([^']+)';/gm)]
        .map(([, specifier = '']) => ({ file, specifier }))
    );

  const wrong = imports.filter(({ file, specifier }) =>
    specifier.startsWith('.')
      ? isInside(react, resolve(main, dirname(file), specifier))
      : !libraries.includes(specifier)
  );

  expect(imports.length).toBeGreaterThan(0);
  expect(wrong).toEqual([]);
});
