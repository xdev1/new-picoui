import type { en } from '../../texts/en.js';
import type { TextParams } from './i18n.js';

export type { UiParams, UiTextKey };

/** The keys of the library's texts (the namespace `'ui'`). */
type UiTextKey = keyof typeof en;

/** The values each text gets in the adapter's `translate`. */
type UiParams = TextParams<typeof en>;
