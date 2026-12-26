import type { AppEvent, Calendar, CalendarSource, Task } from '../domain/calendar.js';
import { calendars as sampleCalendars, events as sampleEvents, tasks as sampleTasks } from './calendar-data.js';
import { withEntry } from './with-entry.js';

export { createSampleCalendarSource };

/** The made-up calendars as a source: kept in the page's memory. */
function createSampleCalendarSource(): CalendarSource {
  let calendars: readonly Calendar[] = sampleCalendars;
  let events: readonly AppEvent[] = sampleEvents;
  let tasks: readonly Task[] = sampleTasks;

  return {
    calendars: async () => calendars,
    events: async () => events,
    tasks: async () => tasks,

    async saveCalendar(calendar) {
      calendars = withEntry(calendars, calendar);
    },

    async removeCalendar(calendar) {
      calendars = calendars.filter(({ id }) => id !== calendar.id);
      events = events.filter((event) => event.calendar !== calendar.id);
      tasks = tasks.filter((task) => task.calendar !== calendar.id);
    },

    async saveEvent(event) {
      events = withEntry(events, event);
    },

    async removeEvent(event) {
      events = events.filter(({ id }) => id !== event.id);
    },

    async saveTask(task) {
      tasks = withEntry(tasks, task);
    },

    async removeTask(task) {
      tasks = tasks.filter(({ id }) => id !== task.id);
    },
  };
}
