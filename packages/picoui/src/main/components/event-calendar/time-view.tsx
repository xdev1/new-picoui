/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import { h } from '../shared/vdom/vdom.js';
import type { PlacedEvent, ShownDays } from './dates.js';
import { dayMinutesOf, MINUTES_PER_HOUR, weekNumberOf } from './dates.js';
import { colorStyle, DayNumber, EventTitle, eventProps, Grounds, WeekLanes } from './event-parts.js';
import type { DayBlock } from './layout.js';
import { dayBlocks, isOnDay, laneRow } from './layout.js';
import { AXIS_WIDTH, COLUMN_WIDTH, HOUR_HEIGHT } from './styles.js';
import type { ViewContext } from './view-context.js';

export type { Hours };
export { TimeView };

// So many lines of whole days show; a day with more has a "more".
const MAX_ALL_DAY_LANES = 4;

// A block of fewer minutes has its title and its time on one line.
const SHORT_MINUTES = 45;

/** The hours a day shows, from one to another. */
type Hours = { readonly from: number; readonly to: number };

/** A week or a day: whole days and longer events in a row on top, the others as blocks in the days' hours. */
function TimeView({ shown, events, grounds, hours, cursor, minuteStep, showWeekNumbers, context }: {
  shown: ShownDays;
  events: readonly PlacedEvent[];
  grounds: readonly PlacedEvent[];
  hours: Hours;
  /** The keyboard's place; `undefined`: none (nothing can be created). */
  cursor: Temporal.PlainDateTime | undefined;
  minuteStep: number;
  showWeekNumbers: boolean;
  context: ViewContext;
}) {
  const { text, formats, now, weekend } = context;
  const days = shown.weeks[0]!;
  const today = now.toPlainDate();
  const columns = `grid-template-columns: repeat(${days.length}, minmax(0, 1fr))`;
  const count = hours.to - hours.from;
  const long = events.filter((placed) => placed.long);
  const timed = events.filter((placed) => !placed.long);

  // A place in the hours, as a share of their height.
  const share = (minutes: number) => ((minutes - hours.from * MINUTES_PER_HOUR) / (count * MINUTES_PER_HOUR)) * 100;
  const height = (from: number, to: number) => `top: ${share(from)}%; height: ${share(to) - share(from)}%`;

  return (
    <div class="scroller" key="time">
      <div class="time" style={`min-width: ${AXIS_WIDTH + (days.length > 1 ? days.length * COLUMN_WIDTH : 0)}em`}>
        <div class="top">
          <div class="row">
            <div class="axis">
              {showWeekNumbers
                ? (
                  <span class="axis-text" aria-label={text('calendarWeek', { week: weekNumberOf(days) })}>
                    {formats.number(weekNumberOf(days))}
                  </span>
                )
                : null}
            </div>
            <div class="heads" style={columns}>
              {days.map((day) => (
                <span
                  class="head"
                  key={String(day)}
                  data-today={day.equals(today) ? '' : undefined}
                  aria-current={day.equals(today) ? 'date' : undefined}
                >
                  {formats.weekday(day)}
                  <DayNumber day={day} context={context} />
                </span>
              ))}
            </div>
          </div>
          <div class="row">
            <div class="axis">
              <span class="axis-text">{text('calendarAllDay', null)}</span>
            </div>
            <div class="days">
              <div class="cells" style={columns}>
                {days.map((day) => (
                  <div
                    class="cell"
                    key={String(day)}
                    data-cell={String(day)}
                    data-drop="day"
                    data-weekend={weekend.includes(day.dayOfWeek) ? '' : undefined}
                  >
                    <Grounds day={day} grounds={grounds} />
                  </div>
                ))}
              </div>
              <WeekLanes days={days} row={laneRow(days, long, MAX_ALL_DAY_LANES)} context={context} />
            </div>
          </div>
        </div>
        <div class="hours" data-from={hours.from} data-to={hours.to} style={`min-height: ${count * HOUR_HEIGHT}em`}>
          <div class="axis" aria-hidden="true">
            {Array.from(
              { length: count - 1 },
              (_, index) => (
                <span class="axis-text" style={`top: ${((index + 1) / count) * 100}%`}>
                  {formats.hour(hours.from + index + 1)}
                </span>
              ),
            )}
          </div>
          <div class="columns" style={columns}>
            <div class="lines">{Array.from({ length: count }, () => <div class="line" />)}</div>
            {days.map((day) => (
              <div
                class="column"
                key={String(day)}
                data-cell={String(day)}
                data-drop="time"
                data-weekend={weekend.includes(day.dayOfWeek) ? '' : undefined}
              >
                {grounds.filter((ground) => ground.long && isOnDay(ground, day)).map(({ event }) => (
                  <span class="ground" key={`ground-${event.id}`} style={colorStyle(event.color)} />
                ))}
                {dayBlocks(day, grounds.filter((ground) => !ground.long)).map(({ placed: { event }, from, to }) => {
                  const start = Math.max(from, hours.from * MINUTES_PER_HOUR);
                  const end = Math.min(to, hours.to * MINUTES_PER_HOUR);

                  return end <= start ? null : (
                    <span
                      class="ground"
                      key={`ground-${event.id}`}
                      style={`${colorStyle(event.color)}bottom: auto; ${height(start, end)}`}
                    >
                      <span class="ground-title">{event.title}</span>
                    </span>
                  );
                })}
                {cursor !== undefined && cursor.toPlainDate().equals(day)
                  ? (
                    <div
                      class="cursor"
                      key="cursor"
                      role="button"
                      tabindex={0}
                      aria-label={`${text('calendarNewEvent', null)}, ${formats.fullDay(day)}, ${formats.time(cursor)}`}
                      style={height(dayMinutesOf(cursor), dayMinutesOf(cursor) + minuteStep)}
                    />
                  )
                  : null}
                {dayBlocks(day, timed).map((block) => (
                  <Block day={day} block={block} style={height(block.from, block.to)} context={context} />
                ))}
                {day.equals(today) && now.hour >= hours.from && now.hour < hours.to
                  ? <span class="now" key="now" style={`top: ${share(dayMinutesOf(now))}%`} />
                  : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Block({ day, block, style, context }: {
  day: Temporal.PlainDate;
  block: DayBlock;
  style: string;
  context: ViewContext;
}) {
  const { placed, column, columns, span, from, to, after } = block;
  const { event } = placed;
  const width = 100 / columns;

  return (
    <button
      {...eventProps(placed, day, context)}
      class="event block"
      data-short={to - from < SHORT_MINUTES ? '' : undefined}
      // A strip at the day's end stays free, to create an event beside the others.
      style={`${colorStyle(event.color)}${style}; inset-inline-start: calc((100% - 0.6em) * ${
        (column * width) / 100
      }); width: calc((100% - 0.6em) * ${(span * width) / 100})`}
    >
      <EventTitle event={event} />
      <span class="event-time">{context.formats.times(placed)}</span>
      {event.description === undefined ? null : <span class="event-description">{event.description}</span>}
      {context.isEditable(placed) && !after ? <span class="resize" data-resize="" /> : null}
    </button>
  );
}
