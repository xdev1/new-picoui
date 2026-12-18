import { describe, expect, it } from 'vitest';

import DE from '../../../locales/de.json' with { type: 'json' };
import EN_MF2 from '../../../locales/en.json' with { type: 'json' };
import { createLocalizer } from '../../main/components/shared/texts.js';
import { EN } from '../../main/texts/en.js';

// The MessageFormat 2 messages in `locales/` must match the master (`texts/en.ts`): the same keys, the same variables.
// The date picker's (prefixed `datePicker`) have a master and a test of their own.
const ownKeys = (messages: object) => Object.keys(messages).filter((key) => !key.startsWith('datePicker')).sort();

const variables = (message: string) =>
  [...new Set([...message.matchAll(/\{\$(\w+)/g)].map((match) => match[1]))].sort();

describe('the texts', () => {
  it('locales/en.json has the keys and variables of the master', () => {
    expect(ownKeys(EN_MF2)).toEqual(Object.keys(EN).sort());
    expect(EN_MF2.valueMissing).toBe(EN.valueMissing(null));
    expect(variables(EN_MF2.tooShort)).toEqual(['count']);
    expect(variables(EN_MF2.tooLong)).toEqual(['count']);
  });

  it('locales/de.json has the keys and variables of the master', () => {
    expect(ownKeys(DE)).toEqual(Object.keys(EN).sort());

    for (const [key, message] of Object.entries(DE)) {
      expect(variables(message)).toEqual(variables(EN_MF2[key as keyof typeof EN_MF2]));
    }
  });

  it('without an adapter, or without a translation: English', () => {
    expect(createLocalizer(undefined)('tooShort', { count: 1 })).toBe('Please enter at least 1 character.');
    expect(createLocalizer({ currentLocale: () => 'de-DE', translate: () => null })('tooLong', { count: 1000 })).toBe(
      'Please enter at most 1.000 characters.',
    );
  });
});
