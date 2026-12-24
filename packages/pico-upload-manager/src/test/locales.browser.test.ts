import { expect, it } from 'vitest';

import deMessages from '../../locales/de.json';
import enMessages from '../../locales/en.json';
import { en } from '../main/texts/en.js';

const variablesOf = (message: string) => [...message.matchAll(/\$(\w+)/g)].map(([, name]) => name);

it('the messages have the keys and the variables of the English texts', () => {
  expect(Object.keys(enMessages)).toEqual(Object.keys(en));
  expect(Object.keys(deMessages)).toEqual(Object.keys(en));

  for (const [key, message] of Object.entries(enMessages)) {
    expect(variablesOf(deMessages[key as keyof typeof en])).toEqual(variablesOf(message));

    if (variablesOf(message).length === 0) {
      expect((en[key as keyof typeof en] as (params: null) => string)(null)).toBe(message);
    }
  }
});
