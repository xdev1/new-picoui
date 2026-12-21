export type { I18nAdapter };

// A copy of the type in picoui's `src/main/api/common/i18n.ts`: a change is made there first, then here.

/**
 * The app's i18n system, as a library sees it. The app writes one adapter and gives it to every library that has texts.
 */
type I18nAdapter = {
  /** The current locale, e.g. `'de-DE'`. */
  currentLocale: () => string;
  /**
   * The translation of a key in `locale`, or `null` when there is none: then the picker uses its own English text.
   * `namespace`: the picker's (`'ui'`). `params`: the values of the text, `null` for none (the picker's texts have
   * none). `locale`: the one the picker formats in.
   */
  translate: (
    namespace: string | null,
    key: string,
    params: Readonly<Record<string, unknown>> | null,
    locale: string,
  ) => string | null;
  /** Reports a change of the language; returns the function that ends the subscription. */
  onChange?: (listener: () => void) => () => void;
};
