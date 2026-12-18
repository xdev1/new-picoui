import type { I18nAdapter } from '../api/i18n.js';
import type { PickerTextKey } from './en.js';
import { en } from './en.js';

export type { Localizer };
export { createLocalizer };

// The namespace of the picker's texts in an `I18nAdapter`, and the prefix of their keys there (`timeFrom` is
// `datePickerTimeFrom`).
const NAMESPACE = 'ui';
const KEY_PREFIX = 'datePicker';

const FALLBACK_LOCALE = 'en-US';

// The locale and the texts, as the adapter reports them at the moment of the call.
type Localizer = Readonly<{
  locale: () => string;
  text: (key: PickerTextKey) => string;
}>;

// The locales the adapter gave, as valid tags: checked once each.
const validLocales = new Map<string, string>();

// Without an adapter, or without a translation (`null`): the English texts, and the locale en-US.
function createLocalizer(i18n: I18nAdapter | undefined): Localizer {
  const locale = () => validLocales.getOrInsertComputed(i18n?.currentLocale() ?? FALLBACK_LOCALE, validLocale);

  return {
    locale,
    text: (key) => i18n?.translate(NAMESPACE, keyInAdapter(key), null, locale()) ?? en[key](),
  };
}

// A key of the picker as the adapter knows it.
function keyInAdapter(key: PickerTextKey): string {
  return KEY_PREFIX + key.charAt(0).toUpperCase() + key.slice(1);
}

// An invalid tag falls back to en-US instead of throwing.
function validLocale(locale: string): string {
  try {
    return new Intl.Locale(locale).toString();
  } catch {
    return FALLBACK_LOCALE;
  }
}
