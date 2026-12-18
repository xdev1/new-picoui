import { describe, expect, it } from 'vitest';

import { TemporalCalendar } from '../../../../main/components/shared/date-picker/calendar/temporal-calendar.js';
import { day, english, german, isoTexts } from './helpers.js';

const iso = (date: Temporal.PlainDate | null) => isoTexts([date])[0];

describe('TemporalCalendar', () => {
  describe('startOf', () => {
    it('gives the first day of a month, a quarter, a year, a decade and a century', () => {
      const date = day('2026-08-19');

      expect(iso(english.startOf('day', date))).toBe('2026-08-19');
      expect(iso(english.startOf('month', date))).toBe('2026-08-01');
      expect(iso(english.startOf('quarter', date))).toBe('2026-07-01');
      expect(iso(english.startOf('year', date))).toBe('2026-01-01');
      expect(iso(english.startOf('decade', date))).toBe('2020-01-01');
      expect(iso(english.startOf('century', date))).toBe('2000-01-01');
    });

    it('a week is a row from the locale\'s first day, named by the Monday of the ISO week of its Thursday', () => {
      // en-US: Sunday March 15 to Saturday March 21, 2026; its Thursday is in ISO week 12, which starts on March 16.
      expect(iso(english.startOf('week', day('2026-03-15')))).toBe('2026-03-16');
      expect(iso(english.startOf('week', day('2026-03-21')))).toBe('2026-03-16');
      expect(iso(english.startOf('week', day('2026-03-14')))).toBe('2026-03-09');

      // de-DE: Monday March 16 to Sunday March 22: the ISO week itself.
      expect(iso(german.startOf('week', day('2026-03-16')))).toBe('2026-03-16');
      expect(iso(german.startOf('week', day('2026-03-22')))).toBe('2026-03-16');
      expect(iso(german.startOf('week', day('2026-03-15')))).toBe('2026-03-09');
    });
  });

  describe('add', () => {
    it('steps by periods', () => {
      expect(iso(english.add('day', day('2026-12-31'), 1))).toBe('2027-01-01');
      expect(iso(english.add('week', day('2026-03-16'), -2))).toBe('2026-03-02');
      expect(iso(english.add('quarter', day('2026-10-01'), 1))).toBe('2027-01-01');
      expect(iso(english.add('decade', day('2020-01-01'), -1))).toBe('2010-01-01');
      expect(iso(english.add('century', day('2000-01-01'), 1))).toBe('2100-01-01');
    });

    it('keeps a day within its month', () => {
      expect(iso(english.add('month', day('2026-01-31'), 1))).toBe('2026-02-28');
      expect(iso(english.add('year', day('2024-02-29'), 1))).toBe('2025-02-28');
    });
  });

  it('knows the locale\'s week: where a day is in its row, and the weekend', () => {
    const sunday = day('2026-03-15');

    expect(english.weekdayIndex(sunday)).toBe(0);
    expect(german.weekdayIndex(sunday)).toBe(6);
    expect(english.isWeekend(sunday)).toBe(true);
    expect(english.isWeekend(day('2026-03-16'))).toBe(false);

    // Egypt: the week starts on Saturday, the weekend is Friday and Saturday.
    const egyptian = new TemporalCalendar('gregory', () => 'ar-EG');

    expect(egyptian.weekdayIndex(day('2026-03-14'))).toBe(0);
    expect(egyptian.isWeekend(day('2026-03-13'))).toBe(true);
    expect(egyptian.isWeekend(sunday)).toBe(false);
  });

  describe('name', () => {
    it('names the periods, short and long', () => {
      expect(english.name('day', day('2026-03-15'), 'short')).toBe('15');
      expect(english.name('day', day('2026-03-15'), 'long')).toBe('Sunday, March 15, 2026');
      expect(english.name('week', day('2026-03-16'), 'short')).toBe('12');
      expect(english.name('month', day('2026-03-01'), 'short')).toBe('Mar');
      expect(english.name('month', day('2026-03-01'), 'long')).toBe('March 2026');
      expect(english.name('quarter', day('2026-10-01'), 'short')).toBe('quarter 4');
      expect(english.name('quarter', day('2026-10-01'), 'long')).toBe('quarter 4 2026');
      expect(english.name('year', day('2026-01-01'), 'long')).toBe('2026');
      expect(english.name('decade', day('2020-01-01'), 'short')).toMatch(/^2020\s–\s2029$/);
      expect(english.name('century', day('2000-01-01'), 'long')).toMatch(/^2000\s–\s2099$/);
    });

    it('in the locale', () => {
      expect(german.name('month', day('2026-03-01'), 'long')).toBe('März 2026');
      expect(german.name('quarter', day('2026-10-01'), 'short')).toBe('Quartal 4');
      expect(german.weekdayName(day('2026-03-16'), 'long')).toBe('Montag');
      expect(english.weekdayName(day('2026-03-16'), 'short')).toBe('Mon');
      expect(english.dateText(day('2026-03-15'))).toBe('Mar 15, 2026');
    });

    it('a day is its number alone, in the locale\'s digits', () => {
      const japanese = new TemporalCalendar('gregory', () => 'ja-JP');
      const egyptian = new TemporalCalendar('gregory', () => 'ar-EG');

      expect(japanese.name('day', day('2026-03-15'), 'short')).toBe('15');
      expect(egyptian.name('day', day('2026-03-15'), 'short')).toBe('١٥');
    });

    it('in the calendar, not in the locale\'s own', () => {
      // Thai uses the Buddhist calendar by default: the Gregorian year stays.
      const thai = new TemporalCalendar('gregory', () => 'th-TH');

      expect(thai.name('year', day('2026-01-01'), 'long')).toContain('2026');
    });
  });

  describe('the value\'s text', () => {
    it('writes a period per unit', () => {
      expect(english.toValue('day', day('2026-12-04'))).toBe('2026-12-04');
      expect(english.toValue('week', day('2026-11-30'))).toBe('2026-W49');
      expect(english.toValue('month', day('2026-12-01'))).toBe('2026-12');
      expect(english.toValue('quarter', day('2026-10-01'))).toBe('2026-Q4');
      expect(english.toValue('year', day('0987-01-01'))).toBe('0987');
    });

    it('reads it back', () => {
      expect(iso(english.fromValue('day', '2026-12-04'))).toBe('2026-12-04');
      expect(iso(english.fromValue('week', '2026-W49'))).toBe('2026-11-30');
      expect(iso(english.fromValue('month', '2026-12'))).toBe('2026-12-01');
      expect(iso(english.fromValue('quarter', '2026-Q4'))).toBe('2026-10-01');
      expect(iso(english.fromValue('year', '2026'))).toBe('2026-01-01');
    });

    it('a week\'s year is the one of its Thursday', () => {
      // December 29, 2025 is the Monday of week 1 of 2026.
      expect(english.toValue('week', day('2025-12-29'))).toBe('2026-W01');
      expect(iso(english.fromValue('week', '2026-W01'))).toBe('2025-12-29');
    });

    it('gives null for what names no period', () => {
      expect(english.fromValue('day', '2026-02-30')).toBeNull();
      expect(english.fromValue('day', '2026-2-3')).toBeNull();
      expect(english.fromValue('day', '2026-12')).toBeNull();
      expect(english.fromValue('month', '2026-13')).toBeNull();
      expect(english.fromValue('month', '2026-00')).toBeNull();
      expect(english.fromValue('quarter', '2026-Q5')).toBeNull();
      expect(english.fromValue('quarter', '2026-Q0')).toBeNull();
      expect(english.fromValue('year', '26')).toBeNull();
      expect(english.fromValue('year', '0000')).toBeNull();
      expect(english.fromValue('day', '')).toBeNull();
    });

    it('a year has week 53 only if it has 53 weeks', () => {
      expect(iso(english.fromValue('week', '2026-W53'))).toBe('2026-12-28');
      expect(english.fromValue('week', '2025-W53')).toBeNull();
      expect(english.fromValue('week', '2026-W00')).toBeNull();
    });
  });

  it('shows the years 1 to 9999', () => {
    expect(iso(english.firstDay)).toBe('0001-01-01');
    expect(iso(english.lastDay)).toBe('9999-12-31');
  });

  // The seam for other calendar systems: another id is another calendar.
  describe('another calendar system', () => {
    const persian = new TemporalCalendar('persian', () => 'en-US');
    const hebrew = new TemporalCalendar('hebrew', () => 'en-US');

    it('counts its own months and years', () => {
      // March 21, 2026 is the first day of the Persian year 1405.
      const date = day('2026-04-05', 'persian');

      expect(iso(persian.startOf('month', date))).toBe('2026-03-21');
      expect(iso(persian.startOf('year', date))).toBe('2026-03-21');
      expect(iso(persian.add('month', day('2026-03-21', 'persian'), 1))).toBe('2026-04-21');
      expect(iso(persian.startOf('decade', date))).toBe('2021-03-21');
    });

    it('names its periods', () => {
      expect(persian.name('month', day('2026-03-21', 'persian'), 'long')).toContain('Farvardin 1405');
      expect(persian.name('day', day('2026-03-21', 'persian'), 'short')).toBe('1');
    });

    it('writes days as ISO 8601, months and years in its own numbers', () => {
      const newYear = day('2026-03-21', 'persian');

      expect(persian.toValue('day', newYear)).toBe('2026-03-21');
      expect(persian.toValue('month', newYear)).toBe('1405-01');
      expect(persian.toValue('year', newYear)).toBe('1405');
      expect(iso(persian.fromValue('month', '1405-01'))).toBe('2026-03-21');
      expect(iso(persian.fromValue('day', '2026-03-21'))).toBe('2026-03-21');
      expect(persian.fromValue('day', '2026-03-21')?.calendarId).toBe('persian');
    });

    it('a Hebrew leap year has thirteen months', () => {
      // The Hebrew year 5787 starts on September 12, 2026.
      const newYear = hebrew.startOf('year', day('2027-03-01', 'hebrew'));
      const nextYear = hebrew.add('year', newYear, 1);
      const months: Temporal.PlainDate[] = [];

      for (
        let month = newYear;
        Temporal.PlainDate.compare(month, nextYear) < 0;
        month = hebrew.add('month', month, 1)
      ) {
        months.push(month);
      }

      expect(iso(newYear)).toBe('2026-09-12');
      expect(months).toHaveLength(13);
    });
  });
});
