import { describe, expect, it } from 'vitest';

import germanMessages from '../../../../../locales/de.json' with { type: 'json' };
import englishMessages from '../../../../../locales/en.json' with { type: 'json' };
import type { I18nAdapter } from '../../../../main/components/shared/date-picker/index.js';
import type { PickerTextKey } from '../../../../main/components/shared/date-picker/texts/en.js';
import { en } from '../../../../main/components/shared/date-picker/texts/en.js';
import { createLocalizer } from '../../../../main/components/shared/date-picker/texts/localizer.js';

const textKeys = Object.keys(en) as PickerTextKey[];

// The picker's messages in a file of `locales/`: the keys with its prefix.
const pickerMessages = (messages: Readonly<Record<string, string>>) =>
  Object.fromEntries(Object.entries(messages).filter(([key]) => key.startsWith('datePicker')));

// The picker's texts as an app's i18n gives them from a file of messages, by the keys the picker asked for.
function textsFrom(messages: Readonly<Record<string, string>>): Record<string, string> {
  const texts: Record<string, string> = {};

  const localizer = createLocalizer({
    currentLocale: () => 'en-US',
    translate: (namespace, key) => {
      const message = namespace === 'ui' ? messages[key] : undefined;

      if (message !== undefined) {
        texts[key] = message;
      }

      return message ?? null;
    },
  });

  for (const key of textKeys) {
    localizer.text(key);
  }

  return texts;
}

// The picker's MessageFormat 2 messages in `locales/` (picoui's, the keys prefixed `datePicker`) must match the
// master (`texts/en.ts`): the same keys, the same texts in English. The texts have no values.
describe('the picker\'s texts', () => {
  it('locales/en.json has the English texts, under the keys the picker asks for', () => {
    expect(textsFrom(englishMessages)).toEqual(pickerMessages(englishMessages));
    expect(Object.values(textsFrom(englishMessages))).toEqual(textKeys.map((key) => en[key]()));
  });

  it('locales/de.json has the keys of the master, without values', () => {
    expect(textsFrom(germanMessages)).toEqual(pickerMessages(germanMessages));
    expect(Object.keys(pickerMessages(germanMessages))).toHaveLength(textKeys.length);

    for (const text of Object.values(pickerMessages(germanMessages))) {
      expect(text).not.toMatch(/\$/);
    }
  });

  it('without an adapter: English and en-US', () => {
    const localizer = createLocalizer(undefined);

    expect(localizer.locale()).toBe('en-US');
    expect(localizer.text('timeFrom')).toBe('From');
  });

  it('the adapter translates, else the English text', () => {
    const i18n: I18nAdapter = {
      currentLocale: () => 'de-DE',
      translate: (namespace, key) => (namespace === 'ui' && key === 'datePickerTimeFrom' ? 'Von' : null),
    };

    const localizer = createLocalizer(i18n);

    expect(localizer.locale()).toBe('de-DE');
    expect(localizer.text('timeFrom')).toBe('Von');
    expect(localizer.text('timeTo')).toBe('To');
  });

  it('an invalid locale falls back to en-US', () => {
    expect(createLocalizer({ currentLocale: () => 'not a locale!', translate: () => null }).locale()).toBe('en-US');
  });
});
