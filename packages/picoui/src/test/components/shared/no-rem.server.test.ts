import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const componentsFolder = join(import.meta.dirname, '../../../main/components');

// Every size is in `em`, on the base of the theme's `fontSize`; only a theme's font size is in `rem`.
it('no element has a size in rem', () => {
  const files = readdirSync(componentsFolder, { recursive: true, encoding: 'utf8' }).filter((file) =>
    /\.tsx?$/.test(file)
  );

  const found = files.flatMap((file) =>
    readFileSync(join(componentsFolder, file), 'utf8')
      .split('\n')
      .filter((line) => /\drem\b/.test(line) && !/^\s*\w*[fF]ontSize: '/.test(line))
      .map((line) => `${file}: ${line.trim()}`)
  );

  expect(files.length).toBeGreaterThan(50);
  expect(found).toEqual([]);
});
