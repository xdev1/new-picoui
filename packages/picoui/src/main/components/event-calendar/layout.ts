import type { PlacedEvent } from './dates.js';
import { dayMinutesOf, isBefore, MINUTES_PER_DAY } from './dates.js';

export type { DayBlock, LaneRow, LaneSegment };
export { byTime, dayBlocks, isOnDay, laneRow };

// Where the events of a row of days and of a day's hours go, without any DOM.

// An event is at least so many minutes high: shorter ones that follow each other are placed side by side.
const LEAST_MINUTES = 25;

/** An event's bar in a row of days: from a column over some, in a lane (a line of the row). */
type LaneSegment = {
  readonly placed: PlacedEvent;
  readonly column: number;
  readonly span: number;
  readonly lane: number;
  /** Whether the event goes on before or after the bar. */
  readonly before: boolean;
  readonly after: boolean;
};

/** A row's bars, and per day how many have no room. */
type LaneRow = {
  readonly segments: readonly LaneSegment[];
  readonly hidden: readonly number[];
  /** How many lanes show, with the line of the days' "more". */
  readonly lanes: number;
};

/** An event's block in a day's hours: its minutes there, and its place among those beside it. */
type DayBlock = {
  readonly placed: PlacedEvent;
  readonly from: number;
  readonly to: number;
  readonly column: number;
  readonly span: number;
  readonly columns: number;
  readonly before: boolean;
  readonly after: boolean;
};

const isOnDay = ({ firstDay, lastDay }: PlacedEvent, day: Temporal.PlainDate) =>
  !isBefore(day, firstDay) && !isBefore(lastDay, day);

/** The order of a day's events: whole days and longer ones first, then by time, then by title. */
function byTime(a: PlacedEvent, b: PlacedEvent): number {
  return Number(b.long) - Number(a.long)
    || Temporal.PlainDateTime.compare(a.start, b.start)
    || Temporal.PlainDateTime.compare(b.end, a.end)
    || a.event.title.localeCompare(b.event.title);
}

/** The bars of a row of days, at most `maxLanes` lines: a day with more has a line that says how many. */
function laneRow(days: readonly Temporal.PlainDate[], events: readonly PlacedEvent[], maxLanes: number): LaneRow {
  const taken: boolean[][] = [];

  const segments = events
    .map((placed) => ({
      placed,
      column: days.findIndex((day) => isOnDay(placed, day)),
      last: days.findLastIndex((day) => isOnDay(placed, day)),
    }))
    .filter(({ column }) => column >= 0)
    // The earliest first, of those the longest: so the bars across days are on top.
    .sort((a, b) => a.column - b.column || b.last - a.last || byTime(a.placed, b.placed))
    .map(({ placed, column, last }): LaneSegment => {
      const free = taken.findIndex((lane) => !lane.slice(column, last + 1).includes(true));
      const lane = free < 0 ? taken.length : free;
      const line = taken[lane] ??= days.map(() => false);

      line.fill(true, column, last + 1);

      return {
        placed,
        column,
        span: last - column + 1,
        lane,
        before: isBefore(placed.firstDay, days[column]!),
        after: isBefore(days[last]!, placed.lastDay),
      };
    });

  // The days with an event beyond the last line: there that line is the "more".
  const overflows = days.map((_, column) => taken.slice(maxLanes).some((lane) => lane[column] === true));

  const isShown = ({ lane, column, span }: LaneSegment) =>
    lane < maxLanes - 1 || (lane === maxLanes - 1 && !overflows.slice(column, column + span).includes(true));

  const covers = (segment: LaneSegment, column: number) =>
    column >= segment.column && column < segment.column + segment.span;

  return {
    segments: segments.filter(isShown),
    hidden: days.map((_, column) => segments.filter((each) => !isShown(each) && covers(each, column)).length),
    lanes: Math.min(maxLanes, taken.length),
  };
}

/** The blocks of a day's hours: events at the same time share the width, and one with room beside it takes it. */
function dayBlocks(day: Temporal.PlainDate, events: readonly PlacedEvent[]): readonly DayBlock[] {
  const pieces = events
    .filter((placed) => isOnDay(placed, day))
    .map((placed) => {
      const before = isBefore(placed.firstDay, day);
      const after = isBefore(day, placed.lastDay);
      const from = before ? 0 : dayMinutesOf(placed.start);
      const end = dayMinutesOf(placed.end);

      return { placed, before, after, from, to: after || (end === 0 && from > 0) ? MINUTES_PER_DAY : end };
    })
    .map((piece) => ({ ...piece, least: Math.max(piece.to, piece.from + LEAST_MINUTES) }))
    .sort((a, b) => a.from - b.from || b.least - a.least || byTime(a.placed, b.placed));

  const blocks: DayBlock[] = [];
  let group: { piece: typeof pieces[number]; column: number }[] = [];
  let groupEnd = 0;

  // The events that overlap each other, directly or through others, share their columns.
  const closeGroup = () => {
    const columns = Math.max(0, ...group.map(({ column }) => column + 1));

    for (const { piece, column } of group) {
      const { least, ...block } = piece;

      const next = group
        .filter((other) => other.column > column && other.piece.from < least && piece.from < other.piece.least)
        .reduce((nearest, other) => Math.min(nearest, other.column), columns);

      blocks.push({ ...block, column, columns, span: next - column });
    }

    group = [];
  };

  for (const piece of pieces) {
    if (piece.from >= groupEnd) {
      closeGroup();
    }

    let column = 0;

    while (group.some((other) => other.column === column && other.piece.least > piece.from)) {
      column++;
    }

    group.push({ piece, column });
    groupEnd = Math.max(groupEnd, piece.least);
  }

  closeGroup();

  return blocks;
}
