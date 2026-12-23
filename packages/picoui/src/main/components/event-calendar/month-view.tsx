/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import { h } from '../shared/vdom/vdom.js';
import type { PlacedEvent, ShownDays } from './dates.js';
import { weekNumberOf } from './dates.js';
import { DayNumber, Grounds, WeekLanes } from './event-parts.js';
import { isOnDay, laneRow } from './layout.js';
import type { ViewContext } from './view-context.js';

export { MonthView };

/** A month: a row per week, the events as bars over its days; as many lines (`maxLanes`) as a row has room for. */
function MonthView({ shown, events, grounds, maxLanes, showWeekNumbers, context }: {
  shown: ShownDays;
  events: readonly PlacedEvent[];
  grounds: readonly PlacedEvent[];
  maxLanes: number;
  showWeekNumbers: boolean;
  context: ViewContext;
}) {
  const { text, formats, now, weekend } = context;
  const today = now.toPlainDate();
  const columns = `grid-template-columns: repeat(${shown.weeks[0]?.length ?? 1}, minmax(0, 1fr))`;

  return (
    <div class="month" key="month" data-numbers={showWeekNumbers ? '' : undefined}>
      <div class="week-heads row" aria-hidden="true">
        {showWeekNumbers ? <span class="week-number" /> : null}
        <div class="heads" style={columns}>
          {shown.weeks[0]?.map((day) => <span class="head">{formats.weekday(day)}</span>)}
        </div>
      </div>
      <div class="weeks">
        {shown.weeks.map((days) => (
          <div class="week" key={String(days[0])}>
            {showWeekNumbers
              ? (
                <span class="week-number" aria-label={text('calendarWeek', { week: weekNumberOf(days) })}>
                  {formats.number(weekNumberOf(days))}
                </span>
              )
              : null}
            <div class="days">
              <div class="cells" style={columns}>
                {days.map((day) => (
                  <div
                    class="cell"
                    role="button"
                    data-cell={String(day)}
                    data-drop="day"
                    data-today={day.equals(today) ? '' : undefined}
                    data-outside={day.month === shown.first.month ? undefined : ''}
                    data-weekend={weekend.includes(day.dayOfWeek) ? '' : undefined}
                    aria-current={day.equals(today) ? 'date' : undefined}
                    aria-label={text('calendarDayEvents', {
                      day: formats.fullDay(day),
                      count: events.filter((placed) => isOnDay(placed, day)).length,
                    })}
                  >
                    <Grounds day={day} grounds={grounds} />
                    <DayNumber day={day} context={context} />
                  </div>
                ))}
              </div>
              <WeekLanes days={days} row={laneRow(days, events, maxLanes)} context={context} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
