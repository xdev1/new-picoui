export type { TextRange };
export { markedRanges, matchesWords, rankOf, searchWords };

// Searching a list by a typed text, without DOM: the quick search's results and the cockpit's start page.

/** A stretch of a text: from `start` up to, not including, `end`. */
type TextRange = { start: number; end: number };

/** The words of a typed text, in lower case. */
function searchWords(query: string): readonly string[] {
  return query.toLowerCase().split(/\s+/).filter((word) => word !== '');
}

/** Whether every word is in one of the texts, in any case; no words: always. */
function matchesWords(words: readonly string[], texts: readonly (string | undefined)[]): boolean {
  const all = texts.join(' ').toLowerCase();

  return words.every((word) => all.includes(word));
}

/**
 * How well a label fits the typed text, the lower the better: `0` it starts with it, `1` one of its words does, `2`
 * it contains it, `3` it does not (the text is found elsewhere, e.g. in a description).
 */
function rankOf(label: string, query: string): number {
  const text = label.toLowerCase();
  const needle = query.trim().toLowerCase();
  const index = text.indexOf(needle);

  if (index === 0) {
    return 0;
  }

  if (index > 0) {
    return /[\s\-_/]/.test(text.charAt(index - 1)) ? 1 : 2;
  }

  return 3;
}

/** Where the words are in a text (the first place of each), in the text's order, those that touch as one. */
function markedRanges(text: string, words: readonly string[]): readonly TextRange[] {
  const lower = text.toLowerCase();

  // A letter whose lower case is longer: the places would be off.
  if (lower.length !== text.length) {
    return [];
  }

  const found = words
    .map((word) => ({ start: lower.indexOf(word), end: lower.indexOf(word) + word.length }))
    .filter((range) => range.start >= 0)
    .sort((a, b) => a.start - b.start);

  const ranges: TextRange[] = [];

  for (const range of found) {
    const last = ranges.at(-1);

    if (last !== undefined && range.start <= last.end) {
      last.end = Math.max(last.end, range.end);
    } else {
      ranges.push(range);
    }
  }

  return ranges;
}
