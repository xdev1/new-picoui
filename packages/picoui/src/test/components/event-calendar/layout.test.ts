import { describe, expect, it } from 'vitest';

import { placedEvent } from '../../../main/components/event-calendar/dates.js';
import { dayBlocks, laneRow } from '../../../main/components/event-calendar/layout.js';

const place = (id: string, start: string, end: string) => placedEvent({ id, title: id, start, end }, 'UTC')!;

const week = Array.from({ length: 7 }, (_, index) => Temporal.PlainDate.from('2026-12-21').add({ days: index }));

describe('laneRow', () => {
  it('puts bars that do not meet on one line, and cuts those that go on', () => {
    const { segments, hidden, lanes } = laneRow(
      week,
      [
        place('fair', '2026-12-19', '2026-12-22'),
        place('trip', '2026-12-22', '2026-12-29'),
        place('talk', '2026-12-23T10:00', '2026-12-23T11:00'),
        place('early', '2026-12-21T08:00', '2026-12-21T09:00'),
      ],
      4,
    );

    expect(
      Object.fromEntries(segments.map((each) => [
        each.placed.event.id,
        [each.column, each.span, each.lane, each.before, each.after],
      ])),
    ).toEqual({
      fair: [0, 2, 0, true, false],
      early: [0, 1, 1, false, false],
      trip: [1, 6, 1, false, true],
      talk: [2, 1, 0, false, false],
    });
    expect([lanes, hidden.some((count) => count > 0)]).toEqual([2, false]);
  });

  it('a day with more has its last line for how many', () => {
    const events = ['a', 'b', 'c', 'd'].map((id) => place(id, '2026-12-23T10:00', '2026-12-23T11:00'));
    const row = laneRow(week, [...events, place('other', '2026-12-24T10:00', '2026-12-24T11:00')], 3);

    expect(row.segments.map(({ placed }) => placed.event.id)).toEqual(['a', 'b', 'other']);
    expect(row.hidden).toEqual([0, 0, 2, 0, 0, 0, 0]);
    expect(row.lanes).toBe(3);
  });
});

describe('dayBlocks', () => {
  const blocks = (...events: [id: string, start: string, end: string][]) =>
    Object.fromEntries(
      dayBlocks(
        Temporal.PlainDate.from('2026-12-23'),
        events.map(([id, start, end]) =>
          place(id, start.length === 5 ? `2026-12-23T${start}` : start, end.length === 5 ? `2026-12-23T${end}` : end)
        ),
      ).map((block) => [block.placed.event.id, [block.column, block.span, block.columns]]),
    );

  it('events at the same time share the width; one after the other has all of it', () => {
    expect(blocks(['a', '09:00', '11:00'], ['b', '10:00', '12:00'], ['c', '12:00', '13:00'])).toEqual({
      a: [0, 1, 2],
      b: [1, 1, 2],
      c: [0, 1, 1],
    });
  });

  it('one with room beside it takes it', () => {
    // `d` is beside `a` only: `b` and `c` are over.
    expect(blocks(['a', '09:00', '13:00'], ['b', '09:00', '10:00'], ['c', '09:00', '10:00'], ['d', '11:00', '12:00']))
      .toEqual({
        a: [0, 1, 3],
        b: [1, 1, 3],
        c: [2, 1, 3],
        d: [1, 2, 3],
      });
  });

  it('cuts an event over midnight at the day\'s ends', () => {
    const [block] = dayBlocks(Temporal.PlainDate.from('2026-12-23'), [
      place('night', '2026-12-22T22:00', '2026-12-23T06:00'),
    ]);

    expect(block).toMatchObject({ from: 0, to: 360, before: true, after: false });
  });
});
