import type { AppText } from 'app-api';

export { textIn };

/** An app's text in the language of `locale`, else in English. */
const textIn = (locale: string, text: AppText) => text[new Intl.Locale(locale).language] ?? text.en;
