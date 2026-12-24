import { useMemo, useState } from 'react';

import type { EventCalendarView } from 'picoui/react';
import { Button, DatePicker, EventCalendar } from 'picoui/react';

import { calendars, events, tasks } from '../../infra/calendar-data.js';
import { appIcons } from '../../shared/icons.js';
import { CalendarList } from './calendar-list.js';
import { TodayPane } from './today-pane.js';

export { CalendarPage };

const views: readonly EventCalendarView[] = ['day', 'week', 'month', 'list'];

// The module "Calendar": the month and the calendars on the left, the events in the middle, the today pane on the right.
function CalendarPage() {
  const today = Temporal.Now.plainDateISO().toString();
  const [date, setDate] = useState(today);
  const [view, setView] = useState<EventCalendarView>('week');
  const [hidden, setHidden] = useState<readonly string[]>([]);
  const shown = useMemo(() => events.filter((event) => !hidden.includes(event.calendar)), [hidden]);

  return (
    <div className="organizer__body">
      <aside className="organizer__side" aria-label="Calendars">
        <Button type="button" variant="primary">
          {appIcons.plus}
          New event
        </Button>
        <DatePicker value={date} highlightCurrent onChange={setDate} />
        <CalendarList
          calendars={calendars}
          hidden={hidden}
          onToggle={(id, visible) =>
            setHidden((before) => visible ? before.filter((each) => each !== id) : [...before, id])}
        />
      </aside>
      <main className="organizer__main">
        <EventCalendar
          label="Events"
          events={shown}
          view={view}
          views={views}
          date={date}
          showWeekNumbers
          onViewChange={(nextView, nextDate) => {
            setView(nextView);
            setDate(nextDate === '' ? today : nextDate);
          }}
        />
      </main>
      <TodayPane today={today} events={shown} tasks={tasks} calendars={calendars} />
    </div>
  );
}
