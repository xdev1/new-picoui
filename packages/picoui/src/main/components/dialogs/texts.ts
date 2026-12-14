import type { I18nAdapter, UiTextKey } from '../../index.js';
import { createLocalizer } from '../shared/texts.js';

export type { DialogsTextKey };
export { dialogText };

// The dialogs' texts: the package's keys `dialog…` (none has values).
type DialogsTextKey = Extract<UiTextKey, `dialog${string}`>;

// A text of the dialogs in the adapter's language, else the English one.
function dialogText(i18n: I18nAdapter | undefined, key: DialogsTextKey): string {
  return createLocalizer(i18n)(key, null);
}
