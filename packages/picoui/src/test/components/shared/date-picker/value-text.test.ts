import { describe, expect, it } from 'vitest';

import type { DatePickerSelectionMode } from '../../../../main/components/shared/date-picker/api/date-picker.js';
import { formatValue, parseValue } from '../../../../main/components/shared/date-picker/model/value-text.js';
import { english, isoTexts } from './helpers.js';

// The value a text is read as in a mode, written again.
const normalized = (mode: DatePickerSelectionMode, text: string) =>
  formatValue(parseValue(text, mode, english), mode, english);

describe('the value\'s text', () => {
  it('names one period per unit', () => {
    expect(normalized('date', '2026-12-04')).toBe('2026-12-04');
    expect(normalized('week', '2026-W49')).toBe('2026-W49');
    expect(normalized('month', '2026-12')).toBe('2026-12');
    expect(normalized('quarter', '2026-Q4')).toBe('2026-Q4');
    expect(normalized('year', '2026')).toBe('2026');
  });

  it('is empty for none, and for what does not fit the mode', () => {
    expect(normalized('date', '')).toBe('');
    expect(normalized('date', '2026-12')).toBe('');
    expect(normalized('month', '2026-12-04')).toBe('');
    expect(normalized('date', 'tomorrow')).toBe('');
  });

  it('a single mode takes one period', () => {
    expect(normalized('date', '2026-12-04,2026-12-05')).toBe('2026-12-04');
  });

  it('a multi mode has its periods sorted, each once', () => {
    expect(normalized('dates', '2026-12-05, 2026-12-04,2026-12-05')).toBe('2026-12-04,2026-12-05');
    expect(isoTexts(parseValue('2026-03,2026-01', 'months', english).periods)).toEqual(
      ['2026-03-01', '2026-01-01'].sort(),
    );
  });

  it('a range has its two ends in order', () => {
    expect(normalized('dateRange', '2026-12-14,2026-12-01')).toBe('2026-12-01,2026-12-14');
    expect(normalized('dateRange', '2026-12-01,2026-12-14,2026-12-20')).toBe('2026-12-01,2026-12-14');
  });

  it('a range of one period has it twice; a range that waits for its end, once', () => {
    expect(normalized('dateRange', '2026-12-04,2026-12-04')).toBe('2026-12-04,2026-12-04');
    expect(normalized('dateRange', '2026-12-04')).toBe('2026-12-04');
  });

  it('leaves out what is invalid, and all after it: a range keeps a valid start', () => {
    expect(normalized('dateRange', '2026-12-04,nonsense')).toBe('2026-12-04');
    expect(normalized('dates', '2026-12-04,nonsense,2026-12-06')).toBe('2026-12-04');
    expect(normalized('dateRange', 'nonsense,2026-12-04')).toBe('');
  });

  it('a date with its time', () => {
    expect(normalized('dateTime', '2026-12-04T14:30')).toBe('2026-12-04T14:30');
    expect(normalized('dateTime', '2026-12-04T9:05')).toBe('2026-12-04T09:05');
    expect(normalized('dateTime', '2026-12-04')).toBe('');
    expect(normalized('dateTime', '2026-12-04T25:00')).toBe('');
    expect(normalized('dateTime', '2026-12-04T14:30T15:00')).toBe('');
  });

  it('a range of dates with times: each end keeps its time', () => {
    expect(normalized('dateTimeRange', '2026-12-14T18:00,2026-12-01T08:00')).toBe('2026-12-01T08:00,2026-12-14T18:00');
  });

  it('a time mode always has a value', () => {
    expect(normalized('time', '14:30')).toBe('14:30');
    expect(normalized('time', '')).toBe('00:00');
    expect(normalized('time', '24:00')).toBe('00:00');
    expect(normalized('timeRange', '08:00,17:30')).toBe('08:00,17:30');
    expect(normalized('timeRange', '17:30,08:00')).toBe('17:30,08:00');
    expect(normalized('timeRange', '08:00')).toBe('08:00,00:00');
  });
});
