import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The package's folder: the tests run in it.
const included = readFileSync('CLAUDE.md', 'utf8')
  .split('\n')
  .filter((line) => line.startsWith('@'))
  .map((line) => line.slice(1));

describe('The instruction files', () => {
  it('has every AGENTS.md of the package in the list of its CLAUDE.md, and no other file', () => {
    const files = ['AGENTS.md', ...globSync('src/**/AGENTS.md')].map((file) => file.replaceAll('\\', '/'));

    expect(included.toSorted()).toEqual(files.toSorted());
  });
});
