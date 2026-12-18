import type { I18nAdapter, UiParams, UiTextKey } from '../../index.js';
import { EN } from '../../texts/en.js';

export { createLocalizer, FALLBACK_LOCALE, localeOf, NAMESPACE };

// The namespace of our texts in an `I18nAdapter`.
const NAMESPACE = 'ui';

const FALLBACK_LOCALE = 'en-US';

// A text in the adapter's language, else the English one (also without an adapter).
function createLocalizer(i18n: I18nAdapter | undefined) {
  const locale = localeOf(i18n);

  return <K extends UiTextKey>(key: K, params: UiParams[K]): string => {
    const english = EN[key] as (values: UiParams[K], locale: string) => string;

    return i18n?.translate(NAMESPACE, key, params, locale) ?? english(params, locale);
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
