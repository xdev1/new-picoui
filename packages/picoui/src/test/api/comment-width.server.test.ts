import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const MAX_WIDTH = 100;
const mainFolder = join(import.meta.dirname, '../../main');

// The folders of the API's files: the main entry's, the React and the Vue wrappers' own.
const apiFolders = ['api', 'react/api', 'vue/api'];

// A comment is narrower than code (`CONVENTIONS.md`, "TypeScript"), and no formatter wraps it.
it(`no comment line of the API is wider than ${MAX_WIDTH} characters`, () => {
  const files = apiFolders.flatMap((folder) =>
    readdirSync(join(mainFolder, folder), { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.ts'))
      .map((file) => join(folder, file))
  );

  const found = files.flatMap((file) =>
    readFileSync(join(mainFolder, file), 'utf8')
      .split('\n')
      .flatMap((line, index) =>
        /^\s*(?:\*|\/\/|\/\*\*)/.test(line) && line.length > MAX_WIDTH ? [`${file}:${index + 1} (${line.length})`] : []
      )
  );

  expect(files.length).toBeGreaterThan(70);
  expect(found).toEqual([]);
});
