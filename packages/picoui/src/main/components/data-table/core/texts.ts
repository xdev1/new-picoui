import type { I18nAdapter } from '../../../index.js';
import { createLocalizer, FALLBACK_LOCALE } from '../../shared/texts.js';

export type { Localizer };
export { localeOf };

// A text of the library by its key and values: in the adapter's language, else English.
type Localizer = ReturnType<typeof createLocalizer>;

// The locale the table formats in (numbers, dates): the adapter's, `en-US` without one or for an invalid tag.
function localeOf(i18n: I18nAdapter | undefined): string {
  try {
    return new Intl.Locale(i18n?.currentLocale() ?? FALLBACK_LOCALE).toString();
  } catch {
    return FALLBACK_LOCALE;
  }
}
