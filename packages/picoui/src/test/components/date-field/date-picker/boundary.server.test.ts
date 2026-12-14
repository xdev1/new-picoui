import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The date picker stays extractable as a package of its own: its folder imports nothing outside itself, and the rest
// of the package reaches it only through its `index.ts`.
const MAIN = resolve(import.meta.dirname, '../../../../main');
const PICKER = join(MAIN, 'components/date-field/date-picker');
const INDEX = join(PICKER, 'index.js');

const IMPORT = /(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g;

function sources(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((path) => /\.tsx?$/.test(path))
    .map((path) => join(dir, path));
}

function importsOf(file: string): string[] {
  return [...readFileSync(file, 'utf8').matchAll(IMPORT)].map((match) => match[1]!);
}

const isOutside = (path: string) => relative(PICKER, path).startsWith('..');

describe('the date picker\'s boundary', () => {
  it('imports nothing outside its folder', () => {
    const outside = sources(PICKER).flatMap((file) =>
      importsOf(file)
        .filter((path) => !path.startsWith('.') || isOutside(resolve(dirname(file), path)))
        .map((path) => `${relative(MAIN, file)}: ${path}`)
    );

    expect(outside).toEqual([]);
  });

  it('is imported only through its index', () => {
    const inside = sources(MAIN)
      .filter(isOutside)
      .flatMap((file) =>
        importsOf(file)
          .filter((path) => path.startsWith('.'))
          .map((path) => resolve(dirname(file), path))
          .filter((path) => !isOutside(path) && path !== INDEX)
          .map((path) => `${relative(MAIN, file)}: ${relative(MAIN, path)}`)
      );

    expect(inside).toEqual([]);
  });
});
