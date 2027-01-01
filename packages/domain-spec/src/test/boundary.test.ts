import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

const main = resolve(import.meta.dirname, '../main');

const files = readdirSync(main, { recursive: true, encoding: 'utf8' }).filter((file) => /\.tsx?$/.test(file));

const imports = files.flatMap((file) =>
  [...readFileSync(join(main, file), 'utf8').matchAll(/^(?:import|export)[^;']*'([^']+)';/gm)]
    .map(([, specifier = '']) => ({ file, specifier }))
);

it('imports nothing but its own files: no library, no picoui, Node only for the disk', () => {
  const outside = imports
    .filter(({ specifier }) => !/^\.\.?\//.test(specifier))
    // A folder on the server is reached by Node alone.
    .filter(({ file, specifier }) => !(/^disk[\\/]/.test(file) && specifier.startsWith('node:')))
    .map(({ file, specifier }) => `${file}: ${specifier}`);

  expect(files.length).toBeGreaterThan(0);
  expect(outside).toEqual([]);
});
