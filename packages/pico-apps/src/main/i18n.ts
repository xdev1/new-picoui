import type { AppText } from 'app-api';
import i18next from 'i18next';
import MF2 from 'i18next-mf2';

import type { I18nAdapter } from 'picoui';
import uiDe from 'picoui/locales/de.json' with { type: 'json' };
import uiEn from 'picoui/locales/en.json' with { type: 'json' };

import de from '../../locales/de.json' with { type: 'json' };
import en from '../../locales/en.json' with { type: 'json' };
import type { Session } from './session.js';

export type { Translate };
export { i18nAdapterOf, textIn, translateIn };

type Translate = (key: keyof typeof en, params?: Readonly<Record<string, unknown>>) => string;

// It has no language of its own: each text is asked for in the session's.
const i18n = i18next.createInstance();

void i18n.use(new MF2({ bidiIsolation: 'none' })).init({
  // The resources are inline, so `init` finishes synchronously.
  initAsync: false,
  lng: 'en',
  fallbackLng: 'en',
  defaultNS: 'shell',
  resources: { en: { shell: en, ui: uiEn }, de: { shell: de, ui: uiDe } },
  interpolation: { escapeValue: false }, // The elements show it as text
});

const translateIn = (locale: string): Translate => (key, params) => i18n.t(key, { ...params, lng: locale });

/** An app's text in the language of `locale`, else in English. */
const textIn = (locale: string, text: AppText) => text[new Intl.Locale(locale).language] ?? text.en;

/** The session's language for picoui's texts. */
function i18nAdapterOf(session: Session): I18nAdapter {
  return {
    currentLocale: () => session.locale,
    translate: (namespace, key, params, locale) => {
      const options = { ns: namespace ?? 'shell', lng: locale };

      return i18n.exists(key, options) ? i18n.t(key, { ...params, ...options }) : null;
    },
    onChange: session.onChange,
  };
}
