export { formatNumber, isNumberDraft, parseNumber };

// The most fraction digits `Intl` shows: a value is shown as it is, not rounded to the default three.
const MAX_FRACTION_DIGITS = 20;

type NumberSymbols = {
  group: string;
  decimal: string;
  // The locale's ten digits (Arabic-Indic, …), by their value.
  digits: readonly string[];
};

const symbolsCache = new Map<string, NumberSymbols>();

/** A number in the locale, grouped (`1,234.5`, German `1.234,5`), with all its fraction digits. */
function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: MAX_FRACTION_DIGITS }).format(value);
}

/**
 * The number of a text typed in the locale; `null` for an empty text, `undefined` for one that is no number.
 * Accepted: the locale's digits or `0`-`9`, its decimal separator, its group separator only between groups of three
 * digits (so `1.5` in German is no number, not 15), a leading `-` or `+` (also `−`), spaces around it.
 */
function parseNumber(text: string, locale: string): number | null | undefined {
  const trimmed = text.trim();

  if (trimmed === '') {
    return null;
  }

  const { group, decimal, digits } = symbolsOf(locale);
  let plain = '';

  for (const char of trimmed.replaceAll('−', '-')) {
    const digit = digits.indexOf(char);

    plain += digit >= 0 ? String(digit) : char === decimal ? '.' : isGroup(char, group) ? ',' : char;
  }

  const match = /^([-+]?)(\d{1,3}(?:,\d{3})+|\d*)(?:\.(\d*))?$/.exec(plain);

  if (match === null || (match[2] === '' && (match[3] ?? '') === '')) {
    return undefined;
  }

  return Number(`${match[1]}${match[2]!.replaceAll(',', '') || '0'}.${match[3] ?? ''}`.replace(/\.$/, ''));
}

/**
 * Whether a text may be typed into a number field: the start of a number in the locale (`parseNumber` reads the whole
 * one). Only the locale's digits or `0`-`9`, its decimal separator (once) and its group separator (before it), and a
 * minus at the start where `signed` (`-` or `−`). Where the groups are (German `1.5`) is not checked: the text may still
 * become a number (`1.500`).
 */
function isNumberDraft(text: string, locale: string, signed: boolean): boolean {
  const { group, decimal, digits } = symbolsOf(locale);
  let plain = '';

  for (const char of text) {
    if (/\d/.test(char) || digits.includes(char)) {
      plain += 'd';
    } else if (char === decimal) {
      plain += '.';
    } else if (isGroup(char, group)) {
      plain += ',';
    } else if (char === '-' || char === '−') {
      plain += '-';
    } else {
      return false;
    }
  }

  return (signed ? /^-?[d,]*(?:\.d*)?$/ : /^[d,]*(?:\.d*)?$/).test(plain);
}

// A group separator, also as a plain space where the locale's is a space of its own (French, Swiss German).
function isGroup(char: string, group: string): boolean {
  return char === group || (/\s/.test(group) && /\s/.test(char)) || (group === '’' && char === '\'');
}

function symbolsOf(locale: string): NumberSymbols {
  let symbols = symbolsCache.get(locale);

  if (symbols === undefined) {
    const parts = new Intl.NumberFormat(locale).formatToParts(12345.6);
    const plain = new Intl.NumberFormat(locale, { useGrouping: false });

    symbols = {
      group: parts.find((part) => part.type === 'group')?.value ?? ',',
      decimal: parts.find((part) => part.type === 'decimal')?.value ?? '.',
      digits: Array.from({ length: 10 }, (_, digit) => plain.format(digit)),
    };
    symbolsCache.set(locale, symbols);
  }

  return symbols;
}
