import type { I18nAdapter, TextParams, UiParams, UiTextKey } from '../../index.js';
import { en } from '../../texts/en.js';

export type { Texts };
export { createLocalizer, FALLBACK_LOCALE, localeOf, localizerOf, NAMESPACE };

// The namespace of our texts in an `I18nAdapter`.
const NAMESPACE = 'ui';

const FALLBACK_LOCALE = 'en-US';

// English texts, the master of their translations: functions of their values and the locale.
type Texts = Readonly<Record<string, (params: never, locale: string) => string>>;

// A text in the adapter's language, else the English one (also without an adapter).
function createLocalizer(i18n: I18nAdapter | undefined) {
  return localizerOf<{ [K in UiTextKey]: (params: UiParams[K], locale: string) => string }>(NAMESPACE, en, i18n);
}

/** The texts of a namespace: in the adapter's language, else the English ones (`english`). */
function localizerOf<T extends Texts>(namespace: string, english: T, i18n: I18nAdapter | undefined) {
  const locale = localeOf(i18n);

  return <K extends keyof T & string>(key: K, params: TextParams<T>[K]): string => {
    const text = english[key] as unknown as (values: TextParams<T>[K], locale: string) => string;

    return i18n?.translate(namespace, key, params as Readonly<Record<string, unknown>> | null, locale)
      ?? text(params, locale);
  };
}

// The adapter's locale now, for formatting (`Intl`); without an adapter, or with an invalid tag, en-US.
function localeOf(i18n: I18nAdapter | undefined): string {
  return validLocale(i18n?.currentLocale() ?? FALLBACK_LOCALE);
}

// An invalid tag falls back to en-US instead of throwing.
function validLocale(locale: string): string {
  try {
    return new Intl.Locale(locale).toString();
  } catch {
    return FALLBACK_LOCALE;
  }
}
