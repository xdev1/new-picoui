import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { DatePickerProperties } from '../../../../main/components/shared/date-picker/api/date-picker.js';
import { PickerModel } from '../../../../main/components/shared/date-picker/model/picker-model.js';
import { day, defaults, english, isoTexts } from './helpers.js';

const noModifiers = { shiftKey: false, rightToLeft: false };

function modelWith(properties: Partial<DatePickerProperties> = {}, value = ''): PickerModel {
  return new PickerModel(english, { ...defaults, ...properties }, value);
}

const titles = (model: PickerModel) => model.sheets().map((sheet) => sheet.title);
const tabStop = (model: PickerModel) => isoTexts([model.tabStop(model.sheets())])[0];

// The tab stop after a key on the cell of a day.
function afterKey(model: PickerModel, from: string, key: string, modifiers = noModifiers): string | null | undefined {
  expect(model.pressKey(day(from), key, modifiers)).toBe(true);

  return tabStop(model);
}

describe('PickerModel', () => {
  beforeEach(() => {
    vi.spyOn(Temporal.Now, 'plainDateISO').mockReturnValue(Temporal.PlainDate.from('2026-03-15'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('what it shows first', () => {
    it('today\'s month, in the view of the mode\'s periods', () => {
      expect(modelWith()).toMatchObject({ view: 'month', value: '' });
      expect(titles(modelWith())).toEqual(['March 2026']);
      expect(modelWith({ selectionMode: 'month' }).view).toBe('year');
      expect(modelWith({ selectionMode: 'quarterRange' }).view).toBe('year');
      expect(modelWith({ selectionMode: 'years' }).view).toBe('decade');
      expect(modelWith({ selectionMode: 'weeks' }).view).toBe('month');
    });

    it('the sheet of the first chosen period', () => {
      expect(titles(modelWith({}, '2026-12-04'))).toEqual(['December 2026']);
      expect(titles(modelWith({ selectionMode: 'dateRange' }, '2027-02-10,2027-04-01'))).toEqual(['February 2027']);
      expect(titles(modelWith({ selectionMode: 'month' }, '2031-05'))).toEqual(['2031']);
    });

    it('a week\'s month is the one of its Thursday', () => {
      // Week 1 of 2026 starts on Monday, December 29, 2025.
      expect(titles(modelWith({ selectionMode: 'week' }, '2026-W01'))).toEqual(['January 2026']);
      expect(titles(modelWith({ selectionMode: 'week' }, '2026-W14'))).toEqual(['April 2026']);
    });

    it('no sheets in a time mode', () => {
      const model = modelWith({ selectionMode: 'time' }, '14:30');

      expect(model.view).toBeNull();
      expect(model.sheets()).toEqual([]);
      expect(model.value).toBe('14:30');
      expect(model.pressKey(day('2026-03-15'), 'ArrowRight', noModifiers)).toBe(false);
    });
  });

  describe('the sheets', () => {
    it('turn by one', () => {
      const model = modelWith();

      model.showNext();
      expect(titles(model)).toEqual(['April 2026']);

      model.showPrevious();
      model.showPrevious();
      expect(titles(model)).toEqual(['February 2026']);
    });

    it('do not turn past the min. and the max. day', () => {
      const model = modelWith({ minDate: day('2026-03-10'), maxDate: day('2026-04-10') });

      model.showPrevious();
      expect(titles(model)).toEqual(['March 2026']);

      model.showNext();
      model.showNext();
      expect(titles(model)).toEqual(['April 2026']);
    });

    it('are as many as fit, at most the max. count, at least one', () => {
      const model = modelWith({ maxSheetCount: 2 });

      expect(titles(model)).toEqual(['March 2026', 'April 2026']);

      expect(model.fitSheets(1)).toBe(true);
      expect(titles(model)).toEqual(['March 2026']);
      expect(model.fitSheets(1)).toBe(false);
      expect(model.fitSheets(0)).toBe(false);
      expect(titles(model)).toEqual(['March 2026']);

      expect(model.fitSheets(5)).toBe(true);
      expect(titles(model)).toEqual(['March 2026', 'April 2026']);
    });

    it('show no day twice: only the first has the days before, only the last the days after', () => {
      const [first, last] = modelWith({ maxSheetCount: 2, calendarSize: 'default' }, '2026-04-10').sheets();

      // April 2026 starts on a Wednesday, May on a Friday.
      expect(first?.cells.slice(0, 3).every((cell) => cell?.outside)).toBe(true);
      expect(first?.cells.slice(-2)).toEqual([null, null]);
      expect(last?.cells.slice(0, 5)).toEqual([null, null, null, null, null]);
      expect(last?.cells.slice(-6).every((cell) => cell?.outside)).toBe(true);
    });

    it('have six weeks in the maximal size, and nothing around the month in the minimal one', () => {
      const cellsOf = (calendarSize: DatePickerProperties['calendarSize']) =>
        modelWith({ calendarSize }, '2026-02-10').sheets()[0]?.cells ?? [];

      expect(cellsOf('minimal')).toHaveLength(28);
      expect(cellsOf('maximal')).toHaveLength(42);
      expect(cellsOf('minimal').some((cell) => cell?.outside)).toBe(false);
    });
  });

  describe('the views', () => {
    it('a title leads up a view, to the decade at most', () => {
      const model = modelWith();

      model.showParentView(0);
      expect(model.view).toBe('year');
      expect(titles(model)).toEqual(['2026']);

      model.showParentView(0);
      expect(model.view).toBe('decade');
      expect(model.parentView).toBeNull();

      model.showParentView(0);
      expect(model.view).toBe('decade');
    });

    it('to the century where the app enables it', () => {
      const model = modelWith({ enableCenturyView: true, selectionMode: 'year' });

      expect(model.parentView).toBe('century');

      model.showParentView(0);
      expect(model.view).toBe('century');
      expect(model.parentView).toBeNull();
    });

    it('the title of the second sheet leads to its period', () => {
      const model = modelWith({ maxSheetCount: 2 }, '2026-12-04');

      model.showParentView(1);

      expect(titles(model)).toEqual(['2027', '2028']);
    });

    it('a cell of a view above leads down, into its period, and chooses nothing', () => {
      const model = modelWith();

      model.showParentView(0);
      model.showParentView(0);

      model.chooseCell(day('2031-01-01'));
      expect(model.view).toBe('year');
      expect(titles(model)).toEqual(['2031']);

      model.chooseCell(day('2031-07-01'));
      expect(model.view).toBe('month');
      expect(titles(model)).toEqual(['July 2031']);
      expect(model.value).toBe('');
    });

    it('resetView goes back to today\'s sheet in the mode\'s view', () => {
      const model = modelWith({}, '2031-07-04');

      model.showParentView(0);
      model.resetView();

      expect(model.view).toBe('month');
      expect(titles(model)).toEqual(['March 2026']);
      expect(model.value).toBe('2031-07-04');
    });
  });

  describe('choosing', () => {
    it('a day', () => {
      const model = modelWith();

      model.chooseCell(day('2026-03-20'));
      expect(model.value).toBe('2026-03-20');
      expect(model.cellState(day('2026-03-20')).chosen).toBe(true);

      model.chooseCell(day('2026-03-20'));
      expect(model.value).toBe('');
    });

    it('a week, by any of its days', () => {
      const model = modelWith({ selectionMode: 'week' });

      model.chooseCell(day('2026-03-18'));

      expect(model.value).toBe('2026-W12');
      // In en-US its row is Sunday, March 15 to Saturday, March 21.
      expect(model.cellState(day('2026-03-15')).chosen).toBe(true);
      expect(model.cellState(day('2026-03-21')).chosen).toBe(true);
      expect(model.cellState(day('2026-03-14')).chosen).toBe(false);
    });

    it('a month, a quarter and a year, each in its view', () => {
      const months = modelWith({ selectionMode: 'months' });
      const quarter = modelWith({ selectionMode: 'quarter' });
      const year = modelWith({ selectionMode: 'year' });

      months.chooseCell(day('2026-07-01'));
      months.chooseCell(day('2026-02-01'));
      quarter.chooseCell(day('2026-10-01'));
      year.chooseCell(day('2027-01-01'));

      expect(months.value).toBe('2026-02,2026-07');
      expect(quarter.sheets()[0]?.cellUnit).toBe('quarter');
      expect(quarter.value).toBe('2026-Q4');
      expect(year.value).toBe('2027');
    });

    it('not what is disabled', () => {
      const model = modelWith({ minDate: day('2026-03-10'), disableWeekends: true });

      model.chooseCell(day('2026-03-09'));
      model.chooseCell(day('2026-03-14'));

      expect(model.value).toBe('');
    });

    it('a range, proposed up to the cell under the pointer while it waits for its end', () => {
      const model = modelWith({ selectionMode: 'dateRange' });

      expect(model.proposeRangeEnd(day('2026-03-14'))).toBe(false);

      model.chooseCell(day('2026-03-10'));
      expect(model.value).toBe('2026-03-10');
      expect(model.cellState(day('2026-03-10'))).toEqual({ chosen: true, inRange: true, inProposedRange: false });

      expect(model.proposeRangeEnd(day('2026-03-14'))).toBe(true);
      expect(model.proposeRangeEnd(day('2026-03-14'))).toBe(false);
      expect(model.cellState(day('2026-03-12'))).toEqual({ chosen: false, inRange: false, inProposedRange: true });
      expect(model.cellState(day('2026-03-15')).inProposedRange).toBe(false);

      // Before the start too.
      expect(model.proposeRangeEnd(day('2026-03-05'))).toBe(true);
      expect(model.cellState(day('2026-03-07')).inProposedRange).toBe(true);

      expect(model.proposeRangeEnd(null)).toBe(true);
      expect(model.cellState(day('2026-03-07')).inProposedRange).toBe(false);

      model.chooseCell(day('2026-03-14'));
      expect(model.value).toBe('2026-03-10,2026-03-14');
      expect(model.cellState(day('2026-03-12'))).toEqual({ chosen: false, inRange: true, inProposedRange: false });
      expect(model.cellState(day('2026-03-14')).chosen).toBe(true);
      expect(model.proposeRangeEnd(day('2026-03-20'))).toBe(false);
    });

    it('fills no cell in a view above', () => {
      const model = modelWith({}, '2026-03-01');

      model.showParentView(0);

      expect(model.cellState(day('2026-03-01')).chosen).toBe(false);
    });

    it('a time, also before its date', () => {
      const model = modelWith({ selectionMode: 'dateTime' });

      model.setTime(0, Temporal.PlainTime.from('14:30'));
      expect(model.value).toBe('');

      model.chooseCell(day('2026-03-10'));
      expect(model.value).toBe('2026-03-10T14:30');
    });
  });

  describe('what the app sets', () => {
    it('a value: what does not fit the mode is left out', () => {
      const model = modelWith();

      model.setValue('2026-12');
      expect(model.value).toBe('');
      expect(titles(model)).toEqual(['March 2026']);

      model.setValue('2026-12-04');
      expect(model.value).toBe('2026-12-04');
      expect(titles(model)).toEqual(['December 2026']);
    });

    it('a new selection mode reads the value again, and shows its own view', () => {
      const model = modelWith({}, '2026-12-04');

      model.setProperties({ ...defaults, selectionMode: 'month' });
      expect(model.view).toBe('year');
      expect(model.value).toBe('');

      model.setProperties({ ...defaults, selectionMode: 'dates' });
      expect(model.view).toBe('month');
      expect(model.value).toBe('2026-12-04');
    });

    it('other properties keep the view and the value', () => {
      const model = modelWith({}, '2026-12-04');

      model.showParentView(0);
      model.setProperties({ ...defaults, showWeekNumbers: true });

      expect(model.view).toBe('year');
      expect(model.value).toBe('2026-12-04');
    });
  });

  describe('the tab stop', () => {
    it('is today\'s cell, else the first one', () => {
      const model = modelWith();

      expect(tabStop(model)).toBe('2026-03-15');

      model.showNext();
      expect(tabStop(model)).toBe('2026-04-01');
    });

    it('is the first chosen cell rather than today\'s', () => {
      expect(tabStop(modelWith({ selectionMode: 'dates' }, '2026-03-20,2026-03-25'))).toBe('2026-03-20');
    });

    it('is the cell the keyboard is on rather than a chosen one', () => {
      const model = modelWith({}, '2026-03-20');

      model.activate(day('2026-03-07'));

      expect(tabStop(model)).toBe('2026-03-07');
    });

    it('is the cell of the period the user came up from', () => {
      const model = modelWith({}, '2031-07-04');

      model.showParentView(0);
      expect(tabStop(model)).toBe('2031-07-01');

      model.showParentView(0);
      expect(tabStop(model)).toBe('2031-01-01');
    });

    it('is never a disabled cell, unless all are', () => {
      expect(tabStop(modelWith({ minDate: day('2026-03-20') }))).toBe('2026-03-20');
      expect(tabStop(modelWith({ minDate: day('2026-05-01') }))).toBe('2026-03-01');
    });
  });

  describe('the keys', () => {
    it('the arrows go by a cell', () => {
      expect(afterKey(modelWith(), '2026-03-15', 'ArrowRight')).toBe('2026-03-16');
      expect(afterKey(modelWith(), '2026-03-15', 'ArrowLeft')).toBe('2026-03-14');
      expect(afterKey(modelWith(), '2026-03-15', 'ArrowDown')).toBe('2026-03-22');
      expect(afterKey(modelWith(), '2026-03-15', 'ArrowUp')).toBe('2026-03-08');
    });

    it('left and right swap from right to left', () => {
      const rightToLeft = { shiftKey: false, rightToLeft: true };

      expect(afterKey(modelWith(), '2026-03-15', 'ArrowRight', rightToLeft)).toBe('2026-03-14');
      expect(afterKey(modelWith(), '2026-03-15', 'ArrowLeft', rightToLeft)).toBe('2026-03-16');
    });

    it('Home and End go to the ends of the row', () => {
      expect(afterKey(modelWith(), '2026-03-18', 'Home')).toBe('2026-03-15');
      expect(afterKey(modelWith(), '2026-03-18', 'End')).toBe('2026-03-21');
      // April 2026 starts on a Wednesday: its first row has three empty places.
      expect(afterKey(modelWith({}, '2026-04-03'), '2026-04-03', 'Home')).toBe('2026-04-01');
    });

    it('Page Up and Page Down go by a sheet, with Shift by a year', () => {
      const model = modelWith();

      expect(afterKey(model, '2026-03-15', 'PageDown')).toBe('2026-04-15');
      expect(titles(model)).toEqual(['April 2026']);

      expect(afterKey(model, '2026-04-15', 'PageUp')).toBe('2026-03-15');
      expect(afterKey(model, '2026-03-15', 'PageDown', { shiftKey: true, rightToLeft: false })).toBe('2027-03-15');
      expect(titles(model)).toEqual(['March 2027']);

      expect(afterKey(modelWith({}, '2026-01-31'), '2026-01-31', 'PageDown')).toBe('2026-02-28');
    });

    it('the sheets follow the keyboard off them', () => {
      const model = modelWith();

      expect(afterKey(model, '2026-03-28', 'ArrowDown')).toBe('2026-04-04');
      expect(titles(model)).toEqual(['April 2026']);

      expect(afterKey(model, '2026-04-01', 'ArrowLeft')).toBe('2026-03-31');
      expect(titles(model)).toEqual(['March 2026']);
    });

    it('several sheets follow by as few sheets as needed', () => {
      const model = modelWith({ maxSheetCount: 2 });

      expect(afterKey(model, '2026-04-28', 'ArrowDown')).toBe('2026-05-05');
      expect(titles(model)).toEqual(['April 2026', 'May 2026']);

      expect(afterKey(model, '2026-04-03', 'ArrowUp')).toBe('2026-03-27');
      expect(titles(model)).toEqual(['March 2026', 'April 2026']);

      // From the first sheet to the second: nothing turns.
      expect(afterKey(model, '2026-03-28', 'ArrowDown')).toBe('2026-04-04');
      expect(titles(model)).toEqual(['March 2026', 'April 2026']);
    });

    it('an arrow skips disabled cells, and stops at the min. and the max. day', () => {
      const model = modelWith({ disableWeekends: true, maxDate: day('2026-03-20') });

      expect(afterKey(model, '2026-03-13', 'ArrowRight')).toBe('2026-03-16');
      expect(afterKey(model, '2026-03-16', 'ArrowLeft')).toBe('2026-03-13');
      expect(afterKey(model, '2026-03-18', 'End')).toBe('2026-03-20');
      // No cell to go to: the keyboard stays where it is.
      expect(afterKey(model, '2026-03-20', 'ArrowRight')).toBe('2026-03-20');
    });

    it('a page goes back from a disabled cell', () => {
      const model = modelWith({ maxDate: day('2026-04-10') });

      expect(afterKey(model, '2026-03-15', 'PageDown')).toBe('2026-04-10');
    });

    it('in the views above too', () => {
      const model = modelWith({ selectionMode: 'month' });

      expect(afterKey(model, '2026-03-01', 'ArrowRight')).toBe('2026-04-01');
      expect(afterKey(model, '2026-03-01', 'ArrowDown')).toBe('2026-07-01');
      expect(afterKey(model, '2026-03-01', 'End')).toBe('2026-04-01');
      expect(afterKey(model, '2026-03-01', 'PageDown')).toBe('2027-03-01');
      expect(titles(model)).toEqual(['2027']);
    });

    it('other keys are not the grid\'s', () => {
      expect(modelWith().pressKey(day('2026-03-15'), 'a', noModifiers)).toBe(false);
      expect(modelWith().pressKey(day('2026-03-15'), 'Tab', noModifiers)).toBe(false);
    });
  });
});
