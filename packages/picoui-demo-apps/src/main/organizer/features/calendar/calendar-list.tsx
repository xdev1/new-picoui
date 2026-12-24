import { Checkbox } from 'picoui/react';

import type { Calendar } from '../../domain/calendar.js';
import { CalendarDot } from '../../shared/calendar-dot.js';

export { CalendarList };

type CalendarListProps = {
  calendars: readonly Calendar[];
  /** The ids of those whose events do not show. */
  hidden: readonly string[];
  onToggle: (id: string, visible: boolean) => void;
};

// The user's calendars, each with its color and whether its events show.
function CalendarList({ calendars, hidden, onToggle }: CalendarListProps) {
  return (
    <section className="organizer__section">
      <h2 className="organizer__caption">Calendars</h2>
      <ul className="organizer__list">
        {calendars.map(({ id, name, color }) => (
          <li key={id} className="organizer__calendar">
            <Checkbox label={name} checked={!hidden.includes(id)} onChange={(checked) => onToggle(id, checked)} />
            <CalendarDot color={color} />
          </li>
        ))}
      </ul>
    </section>
  );
}
