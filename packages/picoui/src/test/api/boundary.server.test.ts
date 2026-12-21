import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, expectTypeOf, it } from 'vitest';

import type * as declared from '../../main/api/elements/date-picker/date-picker-element.js';
import type * as core from '../../main/components/shared/date-picker/index.js';

// The API stays a folder of types of its own: it imports nothing outside itself and no library (but the English
// texts' keys). What it shares with the date picker core, which imports nothing outside its folder either, is a
// copy, which must match.
const main = resolve(import.meta.dirname, '../../main');
const api = join(main, 'api');

function sourcesOf(folder: string): string[] {
  return readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.ts'))
    .map((file) => join(folder, file));
}

// What a file imports or exports from: the texts after `from` and `import`.
function specifiersOf(file: string): string[] {
  const source = readFileSync(file, 'utf8');

  return [...source.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map(([, specifier = '']) => specifier);
}

const isOutside = (path: string) => relative(api, path).startsWith('..');

// The one import from outside: the texts' keys and values are those of the English texts, the master (a copy of
// every key would have to follow each new text).
const allowed = ['api/common/texts.ts: ../../texts/en.js'];

describe('the API\'s boundary', () => {
  it('imports nothing outside its folder, and no library', () => {
    const outside = sourcesOf(api).flatMap((file) =>
      specifiersOf(file)
        .filter((specifier) => !specifier.startsWith('.') || isOutside(resolve(dirname(file), specifier)))
        .map((specifier) => `${relative(main, file)}: ${specifier}`)
    );

    expect(outside).toEqual(allowed);
  });

  it('has the date picker core\'s types as they are', () => {
    expectTypeOf<declared.DatePickerSelectionMode>().toEqualTypeOf<core.DatePickerSelectionMode>();
    expectTypeOf<declared.DatePickerCalendarSize>().toEqualTypeOf<core.DatePickerCalendarSize>();
  });
});
