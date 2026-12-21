export type { I18nAdapter, TextParams };

// The master: the date picker and the file upload have copies in their own `api/i18n.ts`. A change
// is made here first, then there.

/**
 * The app's i18n system, as a library sees it. The app writes one adapter and gives it to every
 * library that has texts.
 */
interface I18nAdapter {
  /** The current locale, e.g. `'de-DE'`. */
  currentLocale: () => string;
  /**
   * The translation of a key in `locale`, or `null` when there is none: then the library uses its
   * own English text. `namespace`: the library's (its name in camelCase, e.g. `'formValidation'`),
   * one the app names for its own keys, or `null` for the app's default namespace. `params`: the
   * raw values (numbers; a date the library formats), `null` for none; the translation formats them
   * and picks the plural (by `count`). `locale`: the one the library formats in (`currentLocale()`,
   * unless it has its own), also for the values: so one text of `de` serves `de-CH`, with its
   * numbers formatted for `de-CH`.
   */
  translate: (
    namespace: string | null,
    key: string,
    params: Readonly<Record<string, unknown>> | null,
    locale: string,
  ) => string | null;
  /** Reports a change of the language; returns the function that ends the subscription. */
  onChange?: (listener: () => void) => () => void;
}

/**
 * The values of each text of a library's English texts (functions of their values and the locale):
 * `TextParams<typeof EN>` gives `{ 'number.min': { min: number }, … }`.
 */
type TextParams<T> = { [K in keyof T]: T[K] extends (params: infer P, locale: string) => string ? P : never };
