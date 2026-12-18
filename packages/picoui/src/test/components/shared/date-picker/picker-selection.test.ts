import { describe, expect, it } from 'vitest';

import type { PickerSelection } from '../../../../main/components/shared/date-picker/model/picker-selection.js';
import {
  emptySelection,
  isChosen,
  togglePeriod,
  withTime,
} from '../../../../main/components/shared/date-picker/model/picker-selection.js';
import type { SelectionCount } from '../../../../main/components/shared/date-picker/model/selection-modes.js';
import { day, isoTexts } from './helpers.js';

// The periods after clicks on the given days, one after the other.
function afterClicks(count: SelectionCount, ...days: string[]): (string | null)[] {
  const selection = days.reduce<PickerSelection>(
    (result, each) => togglePeriod(result, count, day(each)),
    emptySelection,
  );

  return isoTexts(selection.periods);
}

describe('the selection', () => {
  it('a single mode chooses the clicked period, and clears it by a second click', () => {
    expect(afterClicks('single', '2026-03-15')).toEqual(['2026-03-15']);
    expect(afterClicks('single', '2026-03-15', '2026-03-20')).toEqual(['2026-03-20']);
    expect(afterClicks('single', '2026-03-15', '2026-03-15')).toEqual([]);
  });

  it('a multi mode adds and removes, in order', () => {
    expect(afterClicks('multi', '2026-03-20', '2026-03-15')).toEqual(['2026-03-15', '2026-03-20']);
    expect(afterClicks('multi', '2026-03-20', '2026-03-15', '2026-03-20')).toEqual(['2026-03-15']);
  });

  it('a range takes its start, then its end, in order', () => {
    expect(afterClicks('range', '2026-03-15')).toEqual(['2026-03-15']);
    expect(afterClicks('range', '2026-03-15', '2026-03-20')).toEqual(['2026-03-15', '2026-03-20']);
    expect(afterClicks('range', '2026-03-20', '2026-03-15')).toEqual(['2026-03-15', '2026-03-20']);
  });

  it('a second click on the start is a range of one period', () => {
    expect(afterClicks('range', '2026-03-15', '2026-03-15')).toEqual(['2026-03-15', '2026-03-15']);
  });

  it('a click on a finished range starts a new one; on a range of one period, on it, it clears', () => {
    expect(afterClicks('range', '2026-03-15', '2026-03-20', '2026-03-18')).toEqual(['2026-03-18']);
    expect(afterClicks('range', '2026-03-15', '2026-03-15', '2026-03-15')).toEqual([]);
    expect(afterClicks('range', '2026-03-15', '2026-03-15', '2026-03-16')).toEqual(['2026-03-16']);
  });

  it('knows what is chosen, whatever the calendar of the day asked for', () => {
    const selection = togglePeriod(emptySelection, 'single', day('2026-03-15'));

    expect(isChosen(selection, Temporal.PlainDate.from('2026-03-15'))).toBe(true);
    expect(isChosen(selection, day('2026-03-16'))).toBe(false);
  });

  it('keeps a time per slot, and never changes a selection', () => {
    const time = Temporal.PlainTime.from('14:30');
    const selection = withTime(emptySelection, 1, time);

    expect(selection.times.map(String)).toEqual(['00:00:00', '14:30:00']);
    expect(emptySelection.times.map(String)).toEqual(['00:00:00', '00:00:00']);
  });
});
