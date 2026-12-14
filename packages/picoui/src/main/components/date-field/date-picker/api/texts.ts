import type { EN } from '../texts/en.js';
import type { TextParams } from './i18n.js';

export type { DatePickerParams, DatePickerTextKey };

/** The keys of the library's texts (the namespace `'datePicker'`). */
type DatePickerTextKey = keyof typeof EN;

/** The values each text gets in the adapter's `translate`. */
type DatePickerParams = TextParams<typeof EN>;
