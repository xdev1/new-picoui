import { describe, expect, it } from 'vitest';

import DATE_PICKER from '../../../locales/date-picker/de.json' with { type: 'json' };
import UI from '../../../locales/de.json' with { type: 'json' };
import FILE_UPLOAD from '../../../locales/file-upload/de.json' with { type: 'json' };
import { germanI18n } from '../../demo/i18n.js';

const translate = (namespace: string, key: string, params: Readonly<Record<string, unknown>> | null = null) =>
  germanI18n.translate(namespace, key, params, 'de-DE');

describe('the demo\'s German i18n', () => {
  it('renders every message of the German locales', () => {
    for (const [namespace, messages] of Object.entries({ ui: UI, datePicker: DATE_PICKER, fileUpload: FILE_UPLOAD })) {
      for (const [key, message] of Object.entries(messages)) {
        const params = Object.fromEntries(
          [...message.matchAll(/\{\$(\w+)/g)].map((match) => [match[1], 2]),
        );

        // No syntax of a message is left.
        expect(translate(namespace, key, params), `${namespace}.${key}`).toMatch(/^[^{}]+$/);
        expect(translate(namespace, key, params)).not.toMatch(/^\.|undefined/);
      }
    }
  });

  it('writes numbers the German way, and has no translation of an unknown key', () => {
    expect(translate('ui', 'tooLong', { count: 1000 })).toBe('Bitte geben Sie höchstens 1.000 Zeichen ein.');
    expect(translate('ui', 'unknown')).toBeNull();
    expect(translate('app', 'tooLong')).toBeNull();
  });
});
