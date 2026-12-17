import { describe, expect, it } from 'vitest';

import { dosDateTime } from '../../../../main/components/shared/archive/dos-date-time.js';

describe('dosDateTime', () => {
  it('packs the local date and time, the seconds in steps of two', () => {
    expect(dosDateTime(new Date(2026, 11, 11, 15, 42, 37))).toEqual({
      date: (46 << 9) | (12 << 5) | 11,
      time: (15 << 11) | (42 << 5) | 18,
    });
  });

  it('clamps a date before 1980 or after 2107', () => {
    expect(dosDateTime(new Date(1970, 0, 1))).toEqual({ date: (1 << 5) | 1, time: 0 });
    expect(dosDateTime(new Date(2200, 0, 1)).date).toBe((127 << 9) | (12 << 5) | 31);
  });
});
