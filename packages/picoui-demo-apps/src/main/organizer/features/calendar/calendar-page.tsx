import { useCallback, useMemo, useRef, useState } from 'react';

import type { CalendarEvent, EventCalendarView, MenuEntry } from 'picoui/react';
import { Alert, Button, DatePicker, EventCalendar, useDialogs } from 'picoui/react';

import { useCalendarSource } from '../../app/sources.js';
import type { AppEvent, Calendar, Task } from '../../domain/calendar.js';
import { calendarColors, coloredEvents, newEvent } from '../../domain/calendar.js';
import { appIcons } from '../../shared/icons.js';
import { CalendarDialog } from './calendar-dialog.js';
import { CalendarList } from './calendar-list.js';
import { EventDialog } from './event-dialog.js';
import { TodayPane } from './today-pane.js';
import { useCalendarChange, useCalendars, useEvents, useShownEvent, useTaskDone, useTasks } from './use-calendar.js';

export { CalendarPage };

/** How long a click's details wait for a second click, in milliseconds. */
const DOUBLE_CLICK_TIME = 250;

const views: readonly EventCalendarView[] = ['day', 'week', 'month', 'list'];

// One list each while nothing is loaded, so what is made of them stays the same.
const noCalendars: readonly Calendar[] = [];
const noEvents: readonly AppEvent[] = [];
const noTasks: readonly Task[] = [];

// The module "Calendar": the month and the calendars on the left, the events in the middle, the today pane on the right.
/** Whether a pointer event hit an event of the calendar (its part `event`), not a free place. */
function isOnEvent(event: Event): boolean {
  return event.composedPath().some((each) => each instanceof Element && each.part.contains('event'));
}

function CalendarPage() {
  const source = useCalendarSource();
  const dialogs = useDialogs();
  const change = useCalendarChange();
  const show = useShownEvent();
  const today = Temporal.Now.plainDateISO().toString();
  const { data: calendars = noCalendars, error: calendarsError } = useCalendars();
  const { data: events = noEvents, error: eventsError } = useEvents();
  const { data: tasks = noTasks } = useTasks();
  const markDone = useTaskDone();
  const [date, setDate] = useState(today);
  const [view, setView] = useState<EventCalendarView>('week');
  const [hidden, setHidden] = useState<readonly string[]>([]);
  // The event whose details show.
  const [selected, setSelected] = useState('');
  // The event clicked last: a double click edits it.
  const clicked = useRef('');
  // Whether the user works with a pointer: only its click waits for a second one.
  const pointer = useRef(false);
  // The timer of a click's details.
  const details = useRef<ReturnType<typeof setTimeout>>(undefined);
  // An event or a calendar that is edited; the key makes each one a dialog of its own.
  const [editedEvent, setEditedEvent] = useState<{ key: number; event: AppEvent; isNew: boolean }>();
  const [editedCalendar, setEditedCalendar] = useState<{ key: number; calendar: Calendar; isNew: boolean }>();
  const shown = useMemo(() => coloredEvents(events, calendars, hidden), [events, calendars, hidden]);
  // A new event's calendar: the first one that shows.
  const firstCalendar = (calendars.find(({ id }) => !hidden.includes(id)) ?? calendars[0])?.id;
  const error = calendarsError ?? eventsError;

  const create = (time?: { start: string; end: string }) => {
    if (firstCalendar !== undefined) {
      setEditedEvent({ key: Date.now(), event: newEvent(firstCalendar, date, time), isNew: true });
    }
  };

  const edit = useCallback((id: string) => {
    const event = events.find((each) => each.id === id);

    if (event !== undefined) {
      setSelected('');
      setEditedEvent({ key: Date.now(), event, isNew: false });
    }
  }, [events]);

  const remove = useCallback(async (id: string) => {
    const event = events.find((each) => each.id === id);

    if (event === undefined) {
      return;
    }

    const answer = await dialogs.confirm({
      critical: true,
      title: 'Delete event',
      content: `Delete the event "${event.title}"?`,
      buttons: { confirm: 'Delete' },
    });

    if (!answer.canceled) {
      setSelected('');
      void change(() => source.removeEvent(event), 'Event deleted');
    }
  }, [events, dialogs, change, source]);

  // The same function while the events are, so the calendar is not rendered for it.
  const menuOf = useCallback((event: CalendarEvent): readonly MenuEntry[] => [
    { label: 'Edit', onSelect: () => edit(event.id) },
    { label: 'Delete', danger: true, onSelect: () => void remove(event.id) },
  ], [edit, remove]);

  // The user moved an event or pulled its end: only its times are other ones.
  const move = (moved: CalendarEvent) => {
    const event = events.find((each) => each.id === moved.id);

    if (event !== undefined) {
      const { end: _end, ...others } = event;
      const changed = { ...others, start: moved.start, ...(moved.end === undefined ? {} : { end: moved.end }) };

      show(changed);
      void change(() => source.saveEvent(changed));
    }
  };

  const removeCalendar = async (calendar: Calendar) => {
    const answer = await dialogs.confirm({
      critical: true,
      title: 'Delete calendar',
      content: `Delete the calendar "${calendar.name}" with all its events and tasks? They cannot be restored.`,
      buttons: { confirm: 'Delete' },
    });

    if (!answer.canceled) {
      void change(() => source.removeCalendar(calendar), 'Calendar deleted');
    }
  };

  // A new calendar has the first color that no other one has.
  const createCalendar = () => {
    const colors = Object.values(calendarColors);
    const color = colors.find((each) => calendars.every((calendar) => calendar.color !== each)) ?? calendarColors.Blue;

    setEditedCalendar({
      key: Date.now(),
      calendar: { id: crypto.randomUUID(), name: '', color },
      isNew: true,
    });
  };

  return (
    <div className="organizer__body">
      <aside className="organizer__side" aria-label="Calendars">
        <Button type="button" variant="primary" disabled={firstCalendar === undefined} onClick={() => create()}>
          {appIcons.plus}
          New event
        </Button>
        {error !== null && <Alert tone="danger">{error.message}</Alert>}
        <DatePicker value={date} highlightCurrent onChange={setDate} />
        <CalendarList
          calendars={calendars}
          hidden={hidden}
          onToggle={(id, visible) =>
            setHidden((before) => visible ? before.filter((each) => each !== id) : [...before, id])}
          onCreate={createCalendar}
          onEdit={(calendar) => setEditedCalendar({ key: Date.now(), calendar, isNew: false })}
          onRemove={(calendar) => void removeCalendar(calendar)}
        />
      </aside>
      <main className="organizer__main">
        <EventCalendar
          label="Events"
          events={shown}
          view={view}
          views={views}
          date={date}
          selected={selected}
          showWeekNumbers
          editable
          creatable
          eventMenu={menuOf}
          detailsActions={
            <>
              <Button type="button" size="small" onClick={() => edit(selected)}>Edit</Button>
              <Button type="button" size="small" danger onClick={() => void remove(selected)}>Delete</Button>
            </>
          }
          onToggle={setSelected}
          onPointerDown={() => {
            pointer.current = true;
          }}
          onKeyDown={() => {
            pointer.current = false;
          }}
          onSelect={(id, event) => {
            clicked.current = id;

            if (pointer.current) {
              // The details wait for a second click, which edits the event in their place.
              event.preventDefault();
              clearTimeout(details.current);
              details.current = setTimeout(() => setSelected(id), DOUBLE_CLICK_TIME);
            }
          }}
          onDoubleClick={(event) => {
            if (clicked.current !== '' && isOnEvent(event.nativeEvent)) {
              clearTimeout(details.current);
              setSelected('');
              edit(clicked.current);
            }
          }}
          onCreate={create}
          onChange={move}
          onViewChange={(nextView, nextDate) => {
            setView(nextView);
            setDate(nextDate === '' ? today : nextDate);
          }}
        />
      </main>
      <TodayPane
        today={today}
        events={shown}
        tasks={tasks.filter(({ calendar }) => !hidden.includes(calendar))}
        calendars={calendars}
        onTaskDone={markDone}
      />
      {editedEvent !== undefined && (
        <EventDialog
          key={editedEvent.key}
          event={editedEvent.event}
          isNew={editedEvent.isNew}
          calendars={calendars}
          onClose={() => setEditedEvent(undefined)}
        />
      )}
      {editedCalendar !== undefined && (
        <CalendarDialog
          key={editedCalendar.key}
          calendar={editedCalendar.calendar}
          isNew={editedCalendar.isNew}
          onClose={() => setEditedCalendar(undefined)}
        />
      )}
    </div>
  );
}
