import type { I18nAdapter, UiTextKey } from '../../index.js';
import { createLocalizer } from '../shared/texts.js';

export type { ToastsTextKey };
export { toastText };

// The toasts' texts: the package's keys `toast…` (none has values).
type ToastsTextKey = Extract<UiTextKey, `toast${string}`>;

// A text of the toasts in the adapter's language, else the English one.
function toastText(i18n: I18nAdapter | undefined, key: ToastsTextKey): string {
  return createLocalizer(i18n)(key, null);
}
