import { describe, expect, it } from 'vitest';

import UI from '../../../locales/de.json' with { type: 'json' };
import { germanI18n } from '../../explorer/i18n.js';

const translate = (namespace: string, key: string, params: Readonly<Record<string, unknown>> | null = null) =>
  germanI18n.translate(namespace, key, params, 'de-DE');

describe('the explorer\'s German i18n', () => {
  it('renders every message of the German locales', () => {
    for (const [key, message] of Object.entries(UI)) {
      const params = Object.fromEntries([...message.matchAll(/\{\$(\w+)/g)].map((match) => [match[1], 2]));

      // No syntax of a message is left.
      expect(translate('ui', key, params), key).toMatch(/^[^{}]+$/);
      expect(translate('ui', key, params)).not.toMatch(/^\.|undefined/);
    }
  });

  it('writes numbers the German way, and has no translation of an unknown key', () => {
    expect(translate('ui', 'tooLong', { count: 1000 })).toBe('Bitte geben Sie höchstens 1.000 Zeichen ein.');
    expect(translate('ui', 'unknown')).toBeNull();
    expect(translate('app', 'tooLong')).toBeNull();
  });
});
