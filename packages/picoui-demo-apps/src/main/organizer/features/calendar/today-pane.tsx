import { Checkbox } from 'picoui/react';

import type { AppEvent, Calendar, Task } from '../../domain/calendar.js';
import { agendaOf, tasksOf } from '../../domain/calendar.js';
import { dayText, eventTimeText, todayParts } from '../../shared/format.js';

export { TodayPane };

type TodayPaneProps = {
  /** Today's date (`2026-12-23`). */
  today: string;
  events: readonly AppEvent[];
  tasks: readonly Task[];
  /** The calendars, whose colors the tasks have. */
  calendars: readonly Calendar[];
  /** The user checked a task, or took its check away. */
  onTaskDone: (task: Task, done: boolean) => void;
};

// The today pane: the day, the events of today and the days after it, the tasks of the next seven days.
function TodayPane({ today, events, tasks, calendars, onTaskDone }: TodayPaneProps) {
  const { number, weekday, month, week } = todayParts(today);
  const colorOf = (id: string) => calendars.find((calendar) => calendar.id === id)?.color;

  return (
    <aside className="organizer__today" aria-label="Today">
      <div className="organizer__day">
        <span className="organizer__day-number">{number}</span>
        <span>
          <span className="organizer__strong">{weekday}</span>
          <br />
          <span className="organizer__muted">{month} · {week}</span>
        </span>
      </div>
      <div className="organizer__agenda">
        {agendaOf(events, today).map((section) => (
          <section key={section.title} className="organizer__section">
            <h2 className="organizer__caption">{section.title}</h2>
            {section.events.length === 0 && <p className="organizer__muted">No events</p>}
            <ul className="organizer__list">
              {section.events.map((event) => (
                <li key={event.id} className="organizer__agenda-item" style={{ borderColor: event.color }}>
                  <span className="organizer__strong">{event.title}</span>
                  <span className="organizer__muted">{eventTimeText(event, section.title === 'Soon')}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <section className="organizer__section organizer__today-tasks">
        <h2 className="organizer__caption">Tasks</h2>
        <ul className="organizer__list">
          {tasksOf(tasks, 'week', today).map((task) => (
            <li key={task.id} className="organizer__agenda-item" style={{ borderColor: colorOf(task.calendar) }}>
              <Checkbox
                label={task.title}
                checked={false}
                onChange={(done) =>
                  onTaskDone(task, done)}
                description={task.due === undefined
                  ? ''
                  : `${task.due < today ? 'Overdue' : 'Due'}: ${dayText(task.due)}`}
              />
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
