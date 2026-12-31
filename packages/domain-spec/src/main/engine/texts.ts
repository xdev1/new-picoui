export type { TextRules };
export { foldText, textRules };

type TextRules = { readonly fold: (text: string) => string; readonly compare: (a: string, b: string) => number };

const rules = new Map<string, TextRules>();

/** A text without case and accents: two texts are the same when their folds are. */
const foldText = (text: string): string => text.normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase();

/** The rules of texts in a locale, `en` by default. */
function textRules(locale = 'en'): TextRules {
  return rules.getOrInsertComputed(locale, () => {
    const { compare } = new Intl.Collator(locale, { sensitivity: 'base', numeric: true });

    return Object.freeze({ fold: foldText, compare });
  });
}
