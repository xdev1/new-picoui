import { describe, expect, it } from 'vitest';

import { markedRanges, matchesWords, rankOf, searchWords } from '../../../main/components/shared/search.js';

describe('search', () => {
  it('splits a typed text into its words, in lower case', () => {
    expect(searchWords('  Board  MEETINGS ')).toEqual(['board', 'meetings']);
    expect(searchWords('   ')).toEqual([]);
  });

  it('matches when every word is in one of the texts, in any case', () => {
    expect(matchesWords(['board', 'admin'], ['Boards', undefined, 'Admin'])).toBe(true);
    expect(matchesWords(['board', 'users'], ['Boards', 'Admin'])).toBe(false);
    expect(matchesWords([], ['Boards'])).toBe(true);
  });

  it('ranks a label by where the typed text is in it', () => {
    expect(rankOf('Boards', 'boa')).toBe(0);
    expect(rankOf('All boards', 'boa')).toBe(1);
    expect(rankOf('Keyboards', 'boa')).toBe(2);
    expect(rankOf('Meetings', 'boa')).toBe(3);
  });

  it('gives the places of the words in a text, those that touch as one', () => {
    expect(markedRanges('Board meetings', ['meet', 'board'])).toEqual([{ start: 0, end: 5 }, { start: 6, end: 10 }]);
    expect(markedRanges('Boards', ['boa', 'oard'])).toEqual([{ start: 0, end: 5 }]);
    expect(markedRanges('Boards', ['users'])).toEqual([]);
  });
});
