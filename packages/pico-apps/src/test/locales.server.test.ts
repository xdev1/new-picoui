import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '../..');

const messagesOf = (folder: string, language: string): Record<string, string> =>
  JSON.parse(readFileSync(join(ROOT, folder, `${language}.json`), 'utf8'));

const variablesOf = (messages: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(messages).map(([key, message]) => [key, message.match(/\$\w+/g)?.toSorted() ?? []]),
  );

describe.each(['locales', 'packages/notes/locales'])('The messages in %s', (folder) => {
  it('have the same keys and variables in German as in English', () => {
    expect(variablesOf(messagesOf(folder, 'de'))).toEqual(variablesOf(messagesOf(folder, 'en')));
  });
});
