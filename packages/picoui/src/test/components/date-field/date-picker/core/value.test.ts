import { describe, expect, it } from 'vitest';

import { parseValue } from '../../../../../main/components/date-field/date-picker/core/value.js';

describe('parseValue', () => {
  it('reads the keys of each unit', () => {
    expect(parseValue('date', '2026-12-04').keys).toEqual(['2026-12-04']);
    expect(parseValue('week', '2026-W49').keys).toEqual(['2026-W49']);
    expect(parseValue('month', '2026-12').keys).toEqual(['2026-12']);
    expect(parseValue('quarter', '2026-Q4').keys).toEqual(['2026-Q4']);
    expect(parseValue('year', '2026').keys).toEqual(['2026']);
  });

  it('leaves out what does not fit the mode', () => {
    expect(parseValue('date', '2026-12').keys).toEqual([]);
    expect(parseValue('date', '2026-02-30').keys).toEqual([]);
    expect(parseValue('month', '2026-13').keys).toEqual([]);
    expect(parseValue('quarter', '2026-Q5').keys).toEqual([]);
    expect(parseValue('date', 'nonsense').keys).toEqual([]);
  });

  it('a single mode takes one key, a range two in order, a multi mode all, sorted and once', () => {
    expect(parseValue('date', '2026-12-04,2026-12-05').keys).toEqual(['2026-12-04']);
    expect(parseValue('dateRange', '2026-12-09,2026-12-04').keys).toEqual(['2026-12-04', '2026-12-09']);
    expect(parseValue('dateRange', '2026-12-04,2026-12-04').keys).toEqual(['2026-12-04', '2026-12-04']);
    expect(parseValue('dates', '2026-12-09,2026-12-04,2026-12-09').keys).toEqual(['2026-12-04', '2026-12-09']);
  });

  it('a range keeps a valid start without its end', () => {
    expect(parseValue('dateRange', '2026-12-04,oops').keys).toEqual(['2026-12-04']);
  });

  it('reads times', () => {
    expect(parseValue('time', '14:30').times).toEqual([{ hours: 14, minutes: 30 }]);
    expect(parseValue('timeRange', '08:00,17:15').times).toEqual([{ hours: 8, minutes: 0 }, {
      hours: 17,
      minutes: 15,
    }]);
    expect(parseValue('time', '24:00').times).toEqual([]);
  });

  it('reads dates with times', () => {
    expect(parseValue('dateTime', '2026-12-04T14:30')).toEqual({
      keys: ['2026-12-04'],
      times: [{ hours: 14, minutes: 30 }],
    });

    expect(parseValue('dateTimeRange', '2026-12-09T08:00,2026-12-04T17:00')).toEqual({
      keys: ['2026-12-04', '2026-12-09'],
      times: [{ hours: 17, minutes: 0 }, { hours: 8, minutes: 0 }],
    });

    expect(parseValue('dateTime', '2026-12-04').keys).toEqual([]);
  });
});
