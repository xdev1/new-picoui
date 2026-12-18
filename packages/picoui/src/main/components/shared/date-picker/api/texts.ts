import type { EN } from '../texts/en.js';
import type { TextParams } from './i18n.js';

export type { DatePickerParams, DatePickerTextKey };

/** The keys of the picker's texts; in the adapter the namespace `'ui'`, each key prefixed `datePicker` (`datePickerTimeFrom`). */
type DatePickerTextKey = keyof typeof EN;

/** The values each text gets in the adapter's `translate`. */
type DatePickerParams = TextParams<typeof EN>;
