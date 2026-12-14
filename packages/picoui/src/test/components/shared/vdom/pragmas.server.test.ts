import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

// Every `.tsx` file outside `react/` renders with the internal vdom, and names its JSX factory itself, in its first
// lines: so a copy of the package compiles the same in any project, whatever its JSX setting. The React wrappers
// (`react/` folders) use React's JSX.
const PRAGMAS = ['/** @jsxRuntime classic */', '/** @jsx h */', '/** @jsxFrag Fragment */'];

const SRC = join(import.meta.dirname, '../../../..');

function tsxFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);

    if (entry.isDirectory()) {
      return entry.name === 'react' ? [] : tsxFiles(path);
    }

    return entry.name.endsWith('.tsx') ? [path] : [];
  });
}

describe('the JSX pragmas', () => {
  const files = tsxFiles(SRC);

  it('finds the files', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files.map((file) => relative(SRC, file)))('%s starts with the three pragmas', (file) => {
    const lines = readFileSync(join(SRC, file), 'utf8').split('\n').slice(0, PRAGMAS.length);

    expect(lines).toEqual(PRAGMAS);
  });
});
