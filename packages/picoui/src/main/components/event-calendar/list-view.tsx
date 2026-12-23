/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import { h } from '../shared/vdom/vdom.js';
import type { PlacedEvent, ShownDays } from './dates.js';
import { ListEntry } from './event-parts.js';
import { byTime, isOnDay } from './layout.js';
import type { ViewContext } from './view-context.js';

export { DayEntries, ListView };

/** A month's events one below the other, under their days; a day without any is left out. */
function ListView({ shown, events, grounds, context }: {
  shown: ShownDays;
  events: readonly PlacedEvent[];
  grounds: readonly PlacedEvent[];
  context: ViewContext;
}) {
  const today = context.now.toPlainDate();
  const days = shown.weeks[0]!.filter((day) => events.some((placed) => isOnDay(placed, day)));

  return days.length === 0
    ? <div class="empty" key="empty">{context.text('calendarNoEvents', null)}</div>
    : (
      <div class="scroller" key="list">
        <div class="list">
          {days.map((day) => (
            <div class="list-day" key={String(day)} data-today={day.equals(today) ? '' : undefined}>
              <DayEntries day={day} events={events} grounds={grounds} context={context} />
            </div>
          ))}
        </div>
      </div>
    );
}

/** A day's heading and its events. */
function DayEntries({ day, events, grounds, context }: {
  day: Temporal.PlainDate;
  events: readonly PlacedEvent[];
  grounds: readonly PlacedEvent[];
  context: ViewContext;
}) {
  const notes = grounds.filter((ground) => ground.long && isOnDay(ground, day));

  return (
    <div role="group" aria-label={context.formats.fullDay(day)}>
      <div class="list-heading">
        <span data-open-day={context.opensDays ? String(day) : undefined}>{context.formats.fullDay(day)}</span>
        {notes.length === 0
          ? null
          : <span class="list-note">{notes.map(({ event }) => event.title).join(', ')}</span>}
      </div>
      {events.filter((placed) => isOnDay(placed, day)).sort(byTime).map((placed) => (
        <ListEntry day={day} placed={placed} context={context} />
      ))}
    </div>
  );
}
