import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

import { defaultTheme } from '../../main/themes/default.js';

const designLanguage = readFileSync(
  new URL('../../../design-language/design-language.css', import.meta.url),
  'utf8',
);

const tokens = new Map(
  [...designLanguage.matchAll(/^\s*(--ui-[\w-]+):\s*([^;]+);/gm)].map((match) => [match[1]!, match[2]!.trim()]),
);

it('has each token\'s value of the design language as its fallback', () => {
  const read = Object.entries(defaultTheme).flatMap(([key, value]) => {
    const match = /^var\((--ui-[\w-]+), (.+)\)$/.exec(value);

    return match === null ? [] : [{ key, token: match[1]!, fallback: match[2]! }];
  });

  expect(read.length).toBeGreaterThan(20);

  for (const { key, token, fallback } of read) {
    expect(`${key}: ${fallback}`).toBe(`${key}: ${tokens.get(token)}`);
  }
});
