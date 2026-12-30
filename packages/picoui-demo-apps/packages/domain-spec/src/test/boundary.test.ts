import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

const main = resolve(import.meta.dirname, '../main');

it('imports nothing but its own files: no library, no picoui', () => {
  const files = readdirSync(main, { recursive: true, encoding: 'utf8' }).filter((file) => /\.tsx?$/.test(file));

  const outside = files.flatMap((file) =>
    [...readFileSync(join(main, file), 'utf8').matchAll(/^(?:import|export)[^;']*'([^']+)';/gm)]
      .map(([, specifier = '']) => `${file}: ${specifier}`)
      .filter((each) => !/: \.\.?\//.test(each))
  );

  expect(files.length).toBeGreaterThan(0);
  expect(outside).toEqual([]);
});
