import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TemporalCalendar } from '../../../../main/components/shared/date-picker/calendar/temporal-calendar.js';
import type { SheetLayout } from '../../../../main/components/shared/date-picker/model/sheets.js';
import { buildSheet, shownCells } from '../../../../main/components/shared/date-picker/model/sheets.js';
import { day, english, german, isoTexts } from './helpers.js';

const monthOfDays: SheetLayout = {
  sheetUnit: 'month',
  cellUnit: 'day',
  sixWeeks: false,
  showOutsideBefore: true,
  showOutsideAfter: true,
  showWeekNumbers: false,
  highlightWeekends: false,
  limits: { min: english.firstDay, max: english.lastDay, disableWeekends: false },
};

const yearOfMonths: SheetLayout = { ...monthOfDays, sheetUnit: 'year', cellUnit: 'month' };

const march = day('2026-03-01');

describe('buildSheet', () => {
  beforeEach(() => {
    vi.spyOn(Temporal.Now, 'plainDateISO').mockReturnValue(Temporal.PlainDate.from('2026-03-15'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('a month of days', () => {
    it('has the weeks of the month, from the locale\'s first day of the week', () => {
      // March 1, 2026 is a Sunday: the first day of the first row in en-US, the last one in de-DE.
      const inEnglish = buildSheet(english, march, monthOfDays);
      const inGerman = buildSheet(german, march, monthOfDays);

      expect(inEnglish.title).toBe('March 2026');
      expect(inEnglish.columnCount).toBe(7);
      expect(inEnglish.columns.map((column) => column.text)).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
      expect(inEnglish.columns[0]?.label).toBe('Sunday');
      expect(inEnglish.cells).toHaveLength(35);
      expect(isoTexts([inEnglish.cells[0]?.date ?? null, inEnglish.cells.at(-1)?.date ?? null])).toEqual([
        '2026-03-01',
        '2026-04-04',
      ]);

      expect(inGerman.title).toBe('März 2026');
      expect(inGerman.columns.map((column) => column.text)).toEqual(['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']);
      expect(inGerman.cells).toHaveLength(42);
      expect(isoTexts([inGerman.cells[0]?.date ?? null, inGerman.cells.at(-1)?.date ?? null])).toEqual([
        '2026-02-23',
        '2026-04-05',
      ]);
    });

    it('names each day, and marks those of the months around it and today', () => {
      const { cells } = buildSheet(english, march, monthOfDays);
      const [first] = cells;
      const today = cells.find((cell) => cell?.today);
      const outside = cells.filter((cell) => cell?.outside);

      expect(first).toMatchObject({ text: '1', label: 'Sunday, March 1, 2026', outside: false, disabled: false });
      expect(isoTexts([today?.date ?? null])).toEqual(['2026-03-15']);
      expect(isoTexts(outside.map((cell) => cell?.date ?? null))).toEqual([
        '2026-04-01',
        '2026-04-02',
        '2026-04-03',
        '2026-04-04',
      ]);
    });

    it('leaves the places of the days around the month empty, where they are not shown', () => {
      const sheet = buildSheet(german, march, { ...monthOfDays, showOutsideBefore: false, showOutsideAfter: false });

      expect(sheet.cells).toHaveLength(42);
      expect(sheet.cells.slice(0, 6)).toEqual([null, null, null, null, null, null]);
      expect(sheet.cells.slice(-5)).toEqual([null, null, null, null, null]);
      expect(shownCells([sheet])).toHaveLength(31);
    });

    it('has six weeks when asked to, whatever the month', () => {
      // February 2026 is four rows from Sunday to Saturday.
      const february = day('2026-02-01');

      expect(buildSheet(english, february, monthOfDays).cells).toHaveLength(28);
      expect(buildSheet(english, february, { ...monthOfDays, sixWeeks: true }).cells).toHaveLength(42);
      expect(buildSheet(english, march, { ...monthOfDays, sixWeeks: true }).cells).toHaveLength(42);
    });

    it('numbers its rows by the ISO week of their Thursday', () => {
      const layout = { ...monthOfDays, showWeekNumbers: true };

      expect(buildSheet(english, march, layout).rowHeaders).toEqual(['10', '11', '12', '13', '14']);
      expect(buildSheet(german, march, layout).rowHeaders).toEqual(['9', '10', '11', '12', '13', '14']);
      expect(buildSheet(english, march, monthOfDays).rowHeaders).toEqual([]);
    });

    it('highlights the locale\'s weekend', () => {
      const sheet = buildSheet(english, march, { ...monthOfDays, highlightWeekends: true });

      expect(sheet.columns.map((column) => column.weekend)).toEqual([true, false, false, false, false, false, true]);
      expect(sheet.cells.slice(0, 7).map((cell) => cell?.weekend)).toEqual([
        true,
        false,
        false,
        false,
        false,
        false,
        true,
      ]);
      expect(buildSheet(english, march, monthOfDays).cells.some((cell) => cell?.weekend)).toBe(false);
    });

    it('disables the days before the min. and after the max. day, and the weekends', () => {
      const limits = { min: day('2026-03-10'), max: day('2026-03-20'), disableWeekends: true };
      const sheet = buildSheet(english, march, { ...monthOfDays, limits });
      const enabled = shownCells([sheet]).filter((cell) => !cell.disabled);

      // March 14 and 15 are a weekend.
      expect(isoTexts(enabled.map((cell) => cell.date))).toEqual([
        '2026-03-10',
        '2026-03-11',
        '2026-03-12',
        '2026-03-13',
        '2026-03-16',
        '2026-03-17',
        '2026-03-18',
        '2026-03-19',
        '2026-03-20',
      ]);
    });

    it('knows whether the sheets around it have a day to choose', () => {
      const within = (min: string, max: string) =>
        buildSheet(english, march, {
          ...monthOfDays,
          limits: { min: day(min), max: day(max), disableWeekends: false },
        });

      expect(within('2026-02-28', '2026-04-01')).toMatchObject({ hasPrevious: true, hasNext: true });
      expect(within('2026-03-01', '2026-03-31')).toMatchObject({ hasPrevious: false, hasNext: false });
      expect(within('2026-03-10', '2026-03-20')).toMatchObject({ hasPrevious: false, hasNext: false });
    });
  });

  describe('the views above', () => {
    it('a year of months', () => {
      const sheet = buildSheet(english, day('2026-01-01'), yearOfMonths);

      expect(sheet).toMatchObject({ title: '2026', columnCount: 4, columns: [], rowHeaders: [] });
      expect(sheet.cells).toHaveLength(12);
      expect(sheet.cells[2]).toMatchObject({ text: 'Mar', label: 'March 2026', today: true, outside: false });
      expect(sheet.cells.filter((cell) => cell?.today)).toHaveLength(1);
    });

    it('a year of quarters', () => {
      const sheet = buildSheet(english, day('2026-01-01'), { ...yearOfMonths, cellUnit: 'quarter' });

      expect(sheet.columnCount).toBe(2);
      expect(sheet.cells.map((cell) => cell?.text)).toEqual(['quarter 1', 'quarter 2', 'quarter 3', 'quarter 4']);
      expect(isoTexts(sheet.cells.map((cell) => cell?.date ?? null))).toEqual([
        '2026-01-01',
        '2026-04-01',
        '2026-07-01',
        '2026-10-01',
      ]);
    });

    it('a decade of years, with the year before and the year after it', () => {
      const sheet = buildSheet(english, day('2020-01-01'), { ...monthOfDays, sheetUnit: 'decade', cellUnit: 'year' });

      expect(sheet.title).toMatch(/^2020\s–\s2029$/);
      expect(sheet.cells.map((cell) => cell?.text)).toEqual([
        '2019',
        '2020',
        '2021',
        '2022',
        '2023',
        '2024',
        '2025',
        '2026',
        '2027',
        '2028',
        '2029',
        '2030',
      ]);
      expect(sheet.cells.map((cell) => cell?.outside)).toEqual([
        true,
        ...Array.from({ length: 10 }, () => false),
        true,
      ]);
    });

    it('a century of decades', () => {
      const sheet = buildSheet(english, day('2000-01-01'), {
        ...monthOfDays,
        sheetUnit: 'century',
        cellUnit: 'decade',
      });

      expect(sheet.title).toMatch(/^2000\s–\s2099$/);
      expect(sheet.cells).toHaveLength(12);
      expect(sheet.cells[0]?.text).toMatch(/^1990\s–\s1999$/);
      expect(sheet.cells[3]).toMatchObject({ today: true, outside: false });
    });

    it('a month is disabled only when none of its days can be chosen', () => {
      const limits = { min: day('2026-03-31'), max: day('2026-05-01'), disableWeekends: true };
      const sheet = buildSheet(english, day('2026-01-01'), { ...yearOfMonths, limits });

      expect(sheet.cells.map((cell) => cell?.disabled)).toEqual([
        true,
        true,
        false,
        false,
        false,
        true,
        true,
        true,
        true,
        true,
        true,
        true,
      ]);
    });
  });

  // The same builder for every calendar system.
  describe('another calendar system', () => {
    it('a Persian month', () => {
      const persian = new TemporalCalendar('persian', () => 'en-US');
      // The first day of Farvardin 1405, a Saturday.
      const sheet = buildSheet(persian, day('2026-03-21', 'persian'), monthOfDays);
      const own = sheet.cells.filter((cell) => cell !== null && !cell.outside);

      expect(sheet.title).toContain('Farvardin 1405');
      expect(sheet.cells).toHaveLength(42);
      expect(own).toHaveLength(31);
      expect(own.map((cell) => cell?.text).slice(0, 3)).toEqual(['1', '2', '3']);
      expect(sheet.cells[6]).toBe(own[0]);
    });

    it('a Hebrew leap year of thirteen months', () => {
      const hebrew = new TemporalCalendar('hebrew', () => 'en-US');
      const newYear = hebrew.startOf('year', day('2027-03-01', 'hebrew'));
      const sheet = buildSheet(hebrew, newYear, yearOfMonths);

      expect(sheet.title).toContain('5787');
      expect(sheet.cells).toHaveLength(16);
      expect(sheet.cells.filter((cell) => cell !== null && !cell.outside)).toHaveLength(13);
    });
  });
});
