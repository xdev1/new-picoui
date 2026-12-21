import german from '../../../../../locales/de.json' with { type: 'json' };
import type { I18nAdapter } from '../../../../main/components/shared/date-picker/index.js';

export type { PlaygroundI18n };
export { createPlaygroundI18n };

// The texts by language: the package's German ones (the picker's have no values, so their messages are plain texts).
// English is missing on purpose: the picker's own texts are the fallback.
const translations: Readonly<Record<string, Readonly<Record<string, string>>>> = { de: german };

// The playground's i18n: an adapter for its pickers, and the switch of its locale.
type PlaygroundI18n = {
  readonly adapter: I18nAdapter;
  readonly locale: () => string;
  readonly setLocale: (locale: string) => void;
};

// A minimal adapter, as an app writes one for its i18n library: the locale is the playground's, the texts are looked
// up by its language (`de-CH` uses `de`), and a new locale is a change of the language.
function createPlaygroundI18n(startLocale: string): PlaygroundI18n {
  const listeners = new Set<() => void>();
  let locale = startLocale;

  return {
    locale: () => locale,

    setLocale: (next) => {
      if (next !== locale) {
        locale = next;
        listeners.forEach((listener) => listener());
      }
    },

    adapter: {
      currentLocale: () => locale,
      translate: (namespace, key) =>
        namespace === 'ui' ? translations[new Intl.Locale(locale).language]?.[key] ?? null : null,

      onChange: (listener) => {
        listeners.add(listener);

        return () => listeners.delete(listener);
      },
    },
  };
}
