import type { AppHost } from 'app-api';
import i18next from 'i18next';
import MF2 from 'i18next-mf2';

import type { I18nAdapter } from 'picoui';
import uiDe from 'picoui/locales/de.json' with { type: 'json' };
import uiEn from 'picoui/locales/en.json' with { type: 'json' };

import de from '../../locales/de.json' with { type: 'json' };
import en from '../../locales/en.json' with { type: 'json' };

export type { Translate };
export { i18nAdapterOf, translateIn };

type Translate = (key: keyof typeof en, params?: Readonly<Record<string, unknown>>) => string;

// It has no language of its own: each text is asked for in the shell's.
const i18n = i18next.createInstance();

void i18n.use(new MF2({ bidiIsolation: 'none' })).init({
  // The resources are inline, so `init` finishes synchronously.
  initAsync: false,
  lng: 'en',
  fallbackLng: 'en',
  defaultNS: 'notes',
  resources: { en: { notes: en, ui: uiEn }, de: { notes: de, ui: uiDe } },
  interpolation: { escapeValue: false }, // React escapes
});

const translateIn = (locale: string): Translate => (key, params) => i18n.t(key, { ...params, lng: locale });

/** The shell's language for picoui's texts. */
function i18nAdapterOf(host: AppHost): I18nAdapter {
  return {
    currentLocale: () => host.locale,
    translate: (namespace, key, params, locale) => {
      const options = { ns: namespace ?? 'notes', lng: locale };

      return i18n.exists(key, options) ? i18n.t(key, { ...params, ...options }) : null;
    },
    onChange: host.onChange,
  };
}
