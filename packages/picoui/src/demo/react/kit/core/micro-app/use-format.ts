import { useTranslation } from 'react-i18next';

import type { LocaleFormatter } from './api/format.js';
import { localeFormatterOf } from './format.js';

export { useFormat };

/**
 * `Intl`'s formatting in the language of the app's i18next instance (its `I18nextProvider`, e.g. `AppRoot`),
 * following a switch (the component renders again). Without an instance, `en-US`.
 */
function useFormat(): LocaleFormatter {
  const { i18n } = useTranslation();

  return localeFormatterOf(typeof i18n.getFixedT === 'function' && i18n.language ? i18n.language : 'en-US');
}
