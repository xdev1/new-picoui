export type { ParsedSearch, SearchToken, TextPart };
export { markedParts, parseSearch, quoted, tokenAt };

/** What a typed search says: the texts to find, and what narrows it. */
type ParsedSearch = {
  /** The words and the phrases (in quotes) a message has, all of them. */
  terms: string[];
  /** `from:`: texts of which an author's name has one. */
  from: string[];
  /** `in:`: names of conversations, of which a message is in one. */
  in: string[];
  /** `before:`, `after:`, `on:`: a day each (`2026-12-24`); `''`: none. A text that is no day counts for nothing. */
  before: string;
  after: string;
  on: string;
};

/** The modifier the caret is in while it is typed: its key, its value so far, and where it starts in the text. */
type SearchToken = { key: 'from' | 'in'; value: string; start: number };

/** A piece of a text, marked where it is one of the texts searched for. */
type TextPart = { text: string; marked: boolean };

const tokenPattern = /(?:(from|in|before|after|on):)?(?:"([^"]*)"?|(\S+))/gi;
const dayPattern = /^\d{4}-\d{2}-\d{2}$/;

const isDay = (text: string) => dayPattern.test(text) && !Number.isNaN(Date.parse(text));

/**
 * Reads a search as it is typed: words, `"a phrase"`, and the modifiers `from:`, `in:`, `before:`, `after:` and
 * `on:`, whose value may be in quotes (`from:"Priya Nair"`).
 */
function parseSearch(text: string): ParsedSearch {
  const parsed: ParsedSearch = { terms: [], from: [], in: [], before: '', after: '', on: '' };

  for (const [, key, phrase, word] of text.matchAll(tokenPattern)) {
    const value = (phrase ?? word ?? '').trim();
    const modifier = key?.toLowerCase();

    if (value === '') {
      continue;
    }

    if (modifier === 'from' || modifier === 'in') {
      // A direct conversation may be written like a mention: `in:@priya`.
      parsed[modifier].push(value.replace(/^@/, ''));
    } else if (modifier === 'before' || modifier === 'after' || modifier === 'on') {
      parsed[modifier] = isDay(value) ? value : parsed[modifier];
    } else if (!/^(from|in|before|after|on):$/i.test(value)) {
      parsed.terms.push(value);
    }
  }

  return parsed;
}

/** The `from:` or `in:` that ends at the caret, if any. */
function tokenAt(text: string, caret: number): SearchToken | null {
  const found = /(?:^|\s)((from|in):("[^"]*|\S*))$/i.exec(text.slice(0, caret));

  if (!found) {
    return null;
  }

  const [, token = '', key = '', value = ''] = found;

  return { key: key.toLowerCase() as 'from' | 'in', value: value.replace(/^"/, ''), start: caret - token.length };
}

/** A modifier's value as it is typed: in quotes where it has a space. */
function quoted(value: string): string {
  return /\s/.test(value) ? `"${value.replaceAll('"', '')}"` : value;
}

/** A text in pieces, those marked that are one of the terms, whatever their case. */
function markedParts(text: string, terms: readonly string[]): TextPart[] {
  const wanted = terms.filter((term) => term !== '').map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

  if (wanted.length === 0) {
    return [{ text, marked: false }];
  }

  return text
    .split(new RegExp(`(${wanted.join('|')})`, 'gi'))
    .map((part, index) => ({ text: part, marked: index % 2 === 1 }))
    .filter((part) => part.text !== '');
}
