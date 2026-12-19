import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

type EntryTargets = {
  source: string;
  types: string;
  default: string;
};

const root = resolve(import.meta.dirname, '../..');

const manifest = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as {
  exports: Readonly<Record<string, EntryTargets | string>>;
};

const entries = Object.entries(manifest.exports)
  .filter((entry): entry is [string, EntryTargets] => typeof entry[1] !== 'string');

describe('the entries in package.json', () => {
  it.each(entries)('%s has the declarations of its source', (_name, targets) => {
    expect(existsSync(resolve(root, targets.source))).toBe(true);
    expect(targets.types).toBe(targets.source.replace('./src/main/', './dist/types/').replace(/\.ts$/, '.d.ts'));
    // The first condition that matches counts: `types` before `source` would give the explorer the built types.
    expect(Object.keys(targets)).toEqual(['source', 'types', 'default']);
  });
});
