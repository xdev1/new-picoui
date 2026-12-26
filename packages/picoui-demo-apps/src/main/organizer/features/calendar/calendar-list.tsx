import { Button, Checkbox, MenuButton, Tooltip } from 'picoui/react';

import type { Calendar } from '../../domain/calendar.js';
import { CalendarDot } from '../../shared/calendar-dot.js';
import { appIcons } from '../../shared/icons.js';

export { CalendarList };

type CalendarListProps = {
  calendars: readonly Calendar[];
  /** The ids of those whose events do not show. */
  hidden: readonly string[];
  onToggle: (id: string, visible: boolean) => void;
  onCreate: () => void;
  onEdit: (calendar: Calendar) => void;
  onRemove: (calendar: Calendar) => void;
};

// The user's calendars, each with its color, whether its events show, and its menu.
function CalendarList({ calendars, hidden, onToggle, onCreate, onEdit, onRemove }: CalendarListProps) {
  return (
    <section className="organizer__section">
      <div className="organizer__caption-row">
        <h2 className="organizer__caption">Calendars</h2>
        <Tooltip text="New calendar">
          <Button type="button" variant="subtle" size="small" onClick={onCreate}>{appIcons.plus}</Button>
        </Tooltip>
      </div>
      <ul className="organizer__list">
        {calendars.map((calendar) => (
          <li key={calendar.id} className="organizer__calendar">
            <Checkbox
              label={calendar.name}
              checked={!hidden.includes(calendar.id)}
              onChange={(checked) => onToggle(calendar.id, checked)}
            />
            <span className="organizer__calendar-end">
              <CalendarDot color={calendar.color} />
              <MenuButton
                variant="subtle"
                size="small"
                chevronless
                placement="bottom-end"
                aria-label={`Actions for ${calendar.name}`}
                items={[
                  { label: 'Edit', onSelect: () => onEdit(calendar) },
                  { label: 'Delete', danger: true, onSelect: () => onRemove(calendar) },
                ]}
              >
                {appIcons.more}
              </MenuButton>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
