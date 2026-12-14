import { describe, expect, it } from 'vitest';

import DE from '../../../../../locales/file-upload/de.json' with { type: 'json' };
import EN_MF2 from '../../../../../locales/file-upload/en.json' with { type: 'json' };
import { EN } from '../../../../main/components/file-upload/texts/en.js';

// The MessageFormat 2 messages in `locales/` must match the master (`texts/en.ts`): the same keys, the same values.
const KEYS = Object.keys(EN).sort();
const LANGUAGES: Readonly<Record<string, Readonly<Record<string, string>>>> = { en: EN_MF2, de: DE };

// The values of a MessageFormat 2 message: its variables (`{$count}`, `{$size}`).
const mf2Names = (text: string) => new Set([...text.matchAll(/\$(\w+)/g)].map((m) => m[1]));

const SAMPLES: Readonly<Record<string, unknown>> = { count: 3, percent: 42, size: '1.5 kB', types: '.pdf, image/*' };

const english = (key: string) => EN[key as keyof typeof EN] as (values: unknown, locale: string) => string;
const mf2 = (key: string) => EN_MF2[key as keyof typeof EN_MF2];

describe('the texts', () => {
  for (const [language, texts] of Object.entries(LANGUAGES)) {
    it(`locales/${language}.json: the keys and values of the master`, () => {
      expect(Object.keys(texts).sort()).toEqual(KEYS);
      for (const key of KEYS) expect(mf2Names(texts[key]!), key).toEqual(mf2Names(mf2(key)));
    });
  }

  it('the English functions take the values of their MessageFormat 2 messages', () => {
    for (const key of KEYS) {
      const names = [...mf2Names(mf2(key))];
      const text = english(key)(Object.fromEntries(names.map((name) => [name, SAMPLES[name!]])), 'en-US');

      expect(text, key).not.toMatch(/undefined|NaN|[{}]/);
    }
  });

  it('the English default follows the formatting of the locale', () => {
    expect(EN.rejectedCount({ count: 1000 }, 'en-US')).toBe('Too many files, the maximum is 1,000');
    expect(EN.rejectedCount({ count: 1000 }, 'de-CH')).toBe(
      `Too many files, the maximum is ${(1000).toLocaleString('de-CH')}`,
    );
  });
});
