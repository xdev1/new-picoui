/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type { CalendarEvent } from '../../index.js';
import { Icon } from '../shared/app-content.js';
import { Fragment, h } from '../shared/vdom/vdom.js';
import type { PlacedEvent } from './dates.js';
import { isBefore } from './dates.js';
import type { LaneRow } from './layout.js';
import { isOnDay } from './layout.js';
import type { ViewContext } from './view-context.js';

export { colorStyle, DayNumber, EventTitle, eventProps, Grounds, ListEntry, WeekLanes };

/** An event's color as an inline style (known only at run time); nothing for a text that is no color. */
function colorStyle(color: string | undefined): string {
  return color !== undefined && !/[;{}]/.test(color)
      && (typeof CSS === 'undefined' || typeof CSS.supports !== 'function' || CSS.supports('color', color))
    ? `color: ${color}; `
    : '';
}

/** What an event's button has in every view; `day`: the day of its bar or block, an event may have several. */
function eventProps(placed: PlacedEvent, day: Temporal.PlainDate, context: ViewContext) {
  const { event } = placed;
  const { formats, selected, isEditable, isDragged } = context;

  return {
    key: `${event.id}@${day}`,
    type: 'button',
    part: 'event',
    'data-id': event.id,
    'data-place': `${event.id}@${day}`,
    'data-selected': event.id === selected ? '' : undefined,
    'data-editable': isEditable(placed) ? '' : undefined,
    'data-dragged': isDragged(placed) ? '' : undefined,
    'aria-haspopup': 'dialog',
    'aria-label': [event.title, formats.when(placed), event.description].filter(Boolean).join(', '),
  };
}

function EventTitle({ event }: { event: CalendarEvent }) {
  return (
    <span class="event-title">
      {event.icon === undefined ? null : <Icon class="event-icon" icon={event.icon} />}
      {event.title}
    </span>
  );
}

/** The background events of a day (whole days only), over its cell. */
function Grounds({ day, grounds }: { day: Temporal.PlainDate; grounds: readonly PlacedEvent[] }) {
  return (
    <>
      {grounds.filter((ground) => ground.long && isOnDay(ground, day)).map(({ event }) => (
        <span class="ground" key={`ground-${event.id}`} style={colorStyle(event.color)}>
          <span class="ground-title">{event.title}</span>
        </span>
      ))}
    </>
  );
}

function DayNumber({ day, context }: { day: Temporal.PlainDate; context: ViewContext }) {
  return (
    <span class="day-number" data-open-day={context.opensDays ? String(day) : undefined}>
      {day.day === 1 ? context.formats.monthDay(day) : context.formats.dayNumber(day)}
    </span>
  );
}

/** The bars of a row of days, over its cells. */
function WeekLanes({ days, row, context }: {
  days: readonly Temporal.PlainDate[];
  row: LaneRow;
  context: ViewContext;
}) {
  const { text, formats, isEditable } = context;

  return (
    <div class="lanes" style={`grid-template-columns: repeat(${days.length}, minmax(0, 1fr))`}>
      {row.segments.map(({ placed, column, span, lane, before, after }) => {
        const { event } = placed;
        // A time within a day: a dot instead of a ground.
        const timed = !placed.long;

        return (
          <button
            {...eventProps(placed, days[column]!, context)}
            class="event bar"
            data-filled={timed ? undefined : ''}
            data-before={before ? '' : undefined}
            data-after={after ? '' : undefined}
            style={`${colorStyle(event.color)}grid-column: ${column + 1} / span ${span}; grid-row: ${lane + 1}`}
          >
            {timed ? <span class="event-dot" /> : null}
            {event.icon === undefined ? null : <Icon class="event-icon" icon={event.icon} />}
            {placed.allDay || before ? null : <span class="event-time">{formats.time(placed.start)}</span>}
            <span class="event-title">{event.title}</span>
            {isEditable(placed) && placed.long && !after ? <span class="resize" data-resize="" /> : null}
          </button>
        );
      })}
      {row.hidden.map((count, column) =>
        count === 0 ? null : (
          <button
            type="button"
            class="more"
            key={`more-${days[column]}`}
            data-more={String(days[column])}
            aria-haspopup="dialog"
            style={`grid-column: ${column + 1}; grid-row: ${row.lanes}`}
          >
            {text('calendarMore', { count })}
          </button>
        )
      )}
    </div>
  );
}

// An event's time on one of its days.
function timesOn(day: Temporal.PlainDate, placed: PlacedEvent, { text, formats }: ViewContext): string {
  const before = isBefore(placed.firstDay, day);
  const after = isBefore(day, placed.lastDay);

  return placed.allDay || (before && after)
    ? text('calendarAllDay', null)
    : before
    ? `– ${formats.time(placed.end)}`
    : after
    ? `${formats.time(placed.start)} –`
    : formats.times(placed);
}

/** An event as a line of a list, on one of its days. */
function ListEntry({ day, placed, context }: { day: Temporal.PlainDate; placed: PlacedEvent; context: ViewContext }) {
  const { event } = placed;

  return (
    <button {...eventProps(placed, day, context)} class="event entry" style={colorStyle(event.color)}>
      <span class="event-dot" />
      <span class="event-time">{timesOn(day, placed, context)}</span>
      <span class="event-text">
        <EventTitle event={event} />
        {event.description === undefined ? null : <span class="event-description">{event.description}</span>}
      </span>
    </button>
  );
}
