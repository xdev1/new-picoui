import type { DatePickerTextKey, I18nAdapter } from '../index.js';
import { EN } from '../texts/en.js';

export type { Localizer };
export { createLocalizer, FALLBACK_LOCALE, NAMESPACE };

// The namespace of our texts in an `I18nAdapter`.
const NAMESPACE = 'datePicker';

const FALLBACK_LOCALE = 'en-US';

// The texts and the locale for one render, as the adapter reports them right now.
type Localizer = {
  readonly locale: string;
  readonly text: (key: DatePickerTextKey) => string;
};

// Without an adapter, or without a translation (`null`): the English texts, and the locale en-US.
function createLocalizer(i18n: I18nAdapter | undefined): Localizer {
  const locale = validLocale(i18n?.currentLocale() ?? FALLBACK_LOCALE);

  return {
    locale,
    text: (key) => i18n?.translate(NAMESPACE, key, null, locale) ?? EN[key](),
  };
}

// An invalid tag falls back to en-US instead of throwing.
function validLocale(locale: string): string {
  try {
    return new Intl.Locale(locale).toString();
  } catch {
    return FALLBACK_LOCALE;
  }
}
