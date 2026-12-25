import type { I18nAdapter } from 'picoui';
import { localizerOf } from 'picoui/internal';

import { en, NAMESPACE } from './en.js';

export type { Localizer };
export { createLocalizer };

type Localizer = ReturnType<typeof createLocalizer>;

/** This package's texts in the adapter's language, else the English ones. */
function createLocalizer(i18n: I18nAdapter | undefined) {
  return localizerOf(NAMESPACE, en, i18n);
}
