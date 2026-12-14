import { describe, expect, it } from 'vitest';

import { formatNumber, isNumberDraft, parseNumber } from '../../../main/components/number-field/locale-number.js';

describe('parseNumber', () => {
  it('reads a number in the locale', () => {
    expect(parseNumber('1,234.5', 'en-US')).toBe(1234.5);
    expect(parseNumber('1.234,5', 'de-DE')).toBe(1234.5);
    expect(parseNumber('1,5', 'de-DE')).toBe(1.5);
    expect(parseNumber('−3,25', 'de-DE')).toBe(-3.25);
    expect(parseNumber('12 345,6', 'fr-FR')).toBe(12345.6);
    expect(parseNumber('1\'234.5', 'de-CH')).toBe(1234.5);
    expect(parseNumber('١٢٣', 'ar-EG')).toBe(123);
    expect(parseNumber('.5', 'en-US')).toBe(0.5);
  });

  it('gives null for an empty text and undefined for one that is no number', () => {
    expect(parseNumber('  ', 'en-US')).toBeNull();
    expect(parseNumber('abc', 'en-US')).toBeUndefined();
    expect(parseNumber('-', 'en-US')).toBeUndefined();
    // A group separator only between groups of three digits: no silent 15.
    expect(parseNumber('1.5', 'de-DE')).toBeUndefined();
    expect(parseNumber('1,23', 'en-US')).toBeUndefined();
  });
});

describe('formatNumber', () => {
  it('writes a number in the locale, with all its fraction digits', () => {
    expect(formatNumber(1234.5678, 'de-DE')).toBe('1.234,5678');
    expect(formatNumber(1234.5, 'en-US')).toBe('1,234.5');
  });
});

describe('isNumberDraft', () => {
  it('takes the start of a number in the locale', () => {
    expect(isNumberDraft('', 'en-US', false)).toBe(true);
    expect(isNumberDraft('1,234.', 'en-US', false)).toBe(true);
    expect(isNumberDraft('1.5', 'de-DE', false)).toBe(true);
    expect(isNumberDraft('1 234,5', 'fr-FR', false)).toBe(true);
    expect(isNumberDraft('١٢٣', 'ar-EG', false)).toBe(true);
    expect(isNumberDraft('−3', 'en-US', true)).toBe(true);
  });

  it('refuses other characters, a second decimal separator, a group after it and a misplaced or unwanted minus', () => {
    expect(isNumberDraft('12a', 'en-US', true)).toBe(false);
    expect(isNumberDraft('1.2.3', 'en-US', true)).toBe(false);
    expect(isNumberDraft('1.2,3', 'en-US', true)).toBe(false);
    expect(isNumberDraft('1-2', 'en-US', true)).toBe(false);
    expect(isNumberDraft('-2', 'en-US', false)).toBe(false);
    expect(isNumberDraft('+2', 'en-US', true)).toBe(false);
    expect(isNumberDraft('1 2', 'en-US', false)).toBe(false);
  });
});
