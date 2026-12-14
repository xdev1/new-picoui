import { describe, expect, it } from 'vitest';

import DE from '../../../../../../locales/date-picker/de.json' with { type: 'json' };
import EN_MF2 from '../../../../../../locales/date-picker/en.json' with { type: 'json' };
import { createLocalizer } from '../../../../../main/components/date-field/date-picker/core/texts.js';
import type { I18nAdapter } from '../../../../../main/components/date-field/date-picker/index.js';
import { EN } from '../../../../../main/components/date-field/date-picker/texts/en.js';

// The MessageFormat 2 messages in `locales/` must match the master (`texts/en.ts`): the same keys, the same texts in
// English. The texts have no values yet.
const KEYS = Object.keys(EN).sort();

describe('the texts', () => {
  it('locales/en.json has the English texts', () => {
    expect(EN_MF2).toEqual(Object.fromEntries(Object.entries(EN).map(([key, text]) => [key, text()])));
  });

  it('locales/de.json has the keys of the master, without values', () => {
    expect(Object.keys(DE).sort()).toEqual(KEYS);

    for (const text of Object.values(DE)) {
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
      translate: (namespace, key) => namespace === 'datePicker' && key === 'timeFrom' ? 'Von' : null,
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
