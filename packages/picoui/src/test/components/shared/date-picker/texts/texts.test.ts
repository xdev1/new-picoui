import { describe, expect, it } from 'vitest';

import DE from '../../../../../../locales/de.json' with { type: 'json' };
import EN_MF2 from '../../../../../../locales/en.json' with { type: 'json' };
import {
  createLocalizer,
  keyInAdapter,
  NAMESPACE,
} from '../../../../../main/components/shared/date-picker/core/texts.js';
import type { DatePickerTextKey, I18nAdapter } from '../../../../../main/components/shared/date-picker/index.js';
import { EN } from '../../../../../main/components/shared/date-picker/texts/en.js';

// The picker's MessageFormat 2 messages in `locales/` (picoui's, the keys prefixed `datePicker`) must match the master
// (`texts/en.ts`): the same keys, the same texts in English. The texts have no values yet.
const KEYS = Object.keys(EN) as DatePickerTextKey[];

const pickerMessages = (messages: Readonly<Record<string, string>>) =>
  Object.fromEntries(Object.entries(messages).filter(([key]) => key.startsWith('datePicker')));

describe('the texts', () => {
  it('locales/en.json has the English texts', () => {
    expect(pickerMessages(EN_MF2)).toEqual(Object.fromEntries(KEYS.map((key) => [keyInAdapter(key), EN[key]()])));
  });

  it('locales/de.json has the keys of the master, without values', () => {
    expect(Object.keys(pickerMessages(DE)).sort()).toEqual(KEYS.map(keyInAdapter).sort());

    for (const text of Object.values(pickerMessages(DE))) {
      expect(text).not.toMatch(/\$/);
    }
  });

  it('without an adapter: English and en-US', () => {
    const localizer = createLocalizer(undefined);

    expect(localizer.locale).toBe('en-US');
    expect(localizer.text('timeFrom')).toBe('From');
  });

  it('the adapter translates, else the English text', () => {
    const i18n: I18nAdapter = {
      currentLocale: () => 'de-DE',
      translate: (namespace, key) => namespace === NAMESPACE && key === 'datePickerTimeFrom' ? 'Von' : null,
    };

    const localizer = createLocalizer(i18n);

    expect(localizer.locale).toBe('de-DE');
    expect(localizer.text('timeFrom')).toBe('Von');
    expect(localizer.text('timeTo')).toBe('To');
  });

  it('an invalid locale falls back to en-US', () => {
    expect(createLocalizer({ currentLocale: () => 'not a locale!', translate: () => null }).locale).toBe('en-US');
  });
});
