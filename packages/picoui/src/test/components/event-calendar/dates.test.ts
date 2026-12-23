import { describe, expect, it, vi } from 'vitest';

import {
  createDetailOf,
  movedEvent,
  placedEvent,
  resizedEvent,
  shownDays,
  steppedDate,
  weekInfoOf,
  weekNumberOf,
} from '../../../main/components/event-calendar/dates.js';
import type { CalendarEvent } from '../../../main/index.js';

const BERLIN = 'Europe/Berlin';

const english = weekInfoOf('en-US');
const german = weekInfoOf('de-DE');

const day = (text: string) => Temporal.PlainDate.from(text);
const time = (text: string) => Temporal.PlainDateTime.from(text);
const place = (event: Partial<CalendarEvent>) => placedEvent({ id: '1', title: 'One', start: '', ...event }, BERLIN)!;

const times = (event: Partial<CalendarEvent>) => {
  const { start, end } = place(event);

  return [String(start), String(end)];
};

describe('placedEvent', () => {
  it('reads whole days, the last one included', () => {
    expect(times({ start: '2026-12-23', end: '2026-12-24' })).toEqual(['2026-12-23T00:00:00', '2026-12-25T00:00:00']);
    expect(times({ start: '2026-12-23' })).toEqual(['2026-12-23T00:00:00', '2026-12-24T00:00:00']);
    expect(place({ start: '2026-12-23', end: '2026-12-24' })).toMatchObject({ allDay: true, long: true });
  });

  it('reads a time as it is, and a moment in the time zone', () => {
    expect(times({ start: '2026-12-23T14:30' })).toEqual(['2026-12-23T14:30:00', '2026-12-23T15:30:00']);

    expect(times({ start: '2026-12-23T14:30:00Z', end: '2026-12-23T18:00:00+02:00' }))
      .toEqual(['2026-12-23T15:30:00', '2026-12-23T17:00:00']);
  });

  it('an event that ends at midnight is not on the next day; one of 24 hours is long', () => {
    const late = place({ start: '2026-12-23T22:00', end: '2026-12-24T00:00' });

    expect([String(late.lastDay), late.long]).toEqual(['2026-12-23', false]);
    expect(place({ start: '2026-12-23T22:00', end: '2026-12-24T22:00' }).long).toBe(true);
  });

  it('an end before the start is the start', () => {
    expect(times({ start: '2026-12-23T14:00', end: '2026-12-23T12:00' }))
      .toEqual(['2026-12-23T14:00:00', '2026-12-23T14:00:00']);
  });

  it('warns about a text that is no time, and gives nothing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(placedEvent({ id: '1', title: 'One', start: 'tomorrow' }, BERLIN)).toBeUndefined();
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});

describe('movedEvent', () => {
  it('keeps the length and the kind of the texts', () => {
    const moved = (event: Partial<CalendarEvent>, to: string, allDay = false) => {
      const { start, end } = movedEvent(place(event), time(to), allDay, BERLIN);

      return [start, end];
    };

    expect(moved({ start: '2026-12-23T14:00', end: '2026-12-23T15:30' }, '2026-12-24T09:00'))
      .toEqual(['2026-12-24T09:00', '2026-12-24T10:30']);
    expect(moved({ start: '2026-12-23T14:00' }, '2026-12-24T09:00')).toEqual(['2026-12-24T09:00', undefined]);
    expect(moved({ start: '2026-12-23T14:00:00Z' }, '2026-12-24T09:00')).toEqual(['2026-12-24T08:00:00Z', undefined]);
    expect(moved({ start: '2026-12-23', end: '2026-12-25' }, '2026-12-28T00:00', true))
      .toEqual(['2026-12-28', '2026-12-30']);
  });

  it('another kind is a day, or an hour', () => {
    expect(movedEvent(place({ start: '2026-12-23T14:00', end: '2026-12-23T18:00' }), time('2026-12-24'), true, BERLIN))
      .toMatchObject({ start: '2026-12-24', end: '2026-12-24' });
    expect(movedEvent(place({ start: '2026-12-23', end: '2026-12-25' }), time('2026-12-24T10:00'), false, BERLIN))
      .toMatchObject({ start: '2026-12-24T10:00', end: '2026-12-24T11:00' });
  });
});

it('resizedEvent gives the end in the kind of the event', () => {
  expect(resizedEvent(place({ start: '2026-12-23' }), time('2026-12-26'), BERLIN).end).toBe('2026-12-25');
  expect(resizedEvent(place({ start: '2026-12-23T14:00' }), time('2026-12-23T16:00'), BERLIN).end)
    .toBe('2026-12-23T16:00');
  expect(resizedEvent(place({ start: '2026-12-23T14:00:00Z' }), time('2026-12-23T16:00'), BERLIN).end)
    .toBe('2026-12-23T15:00:00Z');
});

it('createDetailOf gives days, the last one included, or times', () => {
  expect(createDetailOf(time('2026-12-23'), time('2026-12-25'), true)).toEqual({
    start: '2026-12-23',
    end: '2026-12-24',
  });
  expect(createDetailOf(time('2026-12-23T09:00'), time('2026-12-23T10:30'), false)).toEqual({
    start: '2026-12-23T09:00',
    end: '2026-12-23T10:30',
  });
});

describe('shownDays', () => {
  it('a month has whole weeks, from the locale\'s first day', () => {
    const { weeks, first, last } = shownDays('month', day('2026-12-23'), english, false);

    expect([weeks.length, String(weeks[0]![0]), String(weeks.at(-1)!.at(-1))]).toEqual([5, '2026-11-29', '2027-01-02']);
    expect([String(first), String(last)]).toEqual(['2026-12-01', '2026-12-31']);
    expect(String(shownDays('month', day('2026-12-23'), german, false).weeks[0]![0])).toBe('2026-11-30');
  });

  it('without the weekend: no week without a day of the month', () => {
    // August 1, 2026 is a Saturday.
    const { weeks } = shownDays('month', day('2026-08-10'), german, true);

    expect([weeks[0]!.length, String(weeks[0]![0])]).toEqual([5, '2026-08-03']);
  });

  it('a week, a day, and the month\'s days in a list', () => {
    expect(String(shownDays('week', day('2026-12-23'), german, false).first)).toBe('2026-12-21');
    expect(shownDays('day', day('2026-12-23'), german, true).weeks.flat()).toHaveLength(1);
    expect(shownDays('list', day('2026-12-23'), german, true).weeks.flat()).toHaveLength(31);
  });
});

it('steppedDate goes by a month, a week or a day, over a weekend left out', () => {
  expect(String(steppedDate('month', day('2026-01-31'), 1, german, false))).toBe('2026-02-01');
  expect(String(steppedDate('week', day('2026-12-23'), -1, german, false))).toBe('2026-12-16');
  expect(String(steppedDate('day', day('2026-12-25'), 1, german, false))).toBe('2026-12-26');
  expect(String(steppedDate('day', day('2026-12-25'), 1, german, true))).toBe('2026-12-28');
});

it('weekNumberOf is the ISO week of the row\'s Thursday', () => {
  const numberOf = (date: string, week: typeof german, hideWeekends = false) =>
    weekNumberOf(shownDays('week', day(date), week, hideWeekends).weeks[0]!);

  expect([numberOf('2026-12-23', german), numberOf('2026-12-23', english), numberOf('2027-01-01', german)])
    .toEqual([52, 52, 53]);
  expect(numberOf('2026-12-23', english, true)).toBe(52);
});
