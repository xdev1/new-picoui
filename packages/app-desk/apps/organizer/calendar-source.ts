import type {
  AppEvent,
  Calendar,
  CalendarSource,
  Task,
} from '../../../picoui-demo-apps/src/main/organizer/domain/calendar.js';
import { calendarColors } from '../../../picoui-demo-apps/src/main/organizer/domain/calendar.js';
import type { AppHost } from '../../src/main/apps.js';
import { rowsOf } from './rows.js';

export { calendarSourceOf };

/** A row of `organizer_events`. */
type EventRow = {
  id: string;
  calendar_id: string;
  title: string;
  starts: string;
  ends: string | null;
  description: string | null;
};

/** A row of `organizer_tasks`. */
type TaskRow = {
  id: string;
  calendar_id: string;
  title: string;
  priority: Task['priority'];
  due: string | null;
  progress: number;
};

// The calendar a user has from the start.
const FIRST_CALENDAR = 'Personal';

const eventOf = (row: EventRow): AppEvent => ({
  id: row.id,
  calendar: row.calendar_id,
  title: row.title,
  start: row.starts,
  ...(row.ends === null ? {} : { end: row.ends }),
  ...(row.description === null ? {} : { description: row.description }),
});

const taskOf = (row: TaskRow): Task => ({
  id: row.id,
  calendar: row.calendar_id,
  title: row.title,
  priority: row.priority,
  progress: row.progress,
  ...(row.due === null ? {} : { due: row.due }),
});

/**
 * The user's calendars with their events and tasks in the tenant: rows of `organizer_calendars`,
 * `organizer_events` and `organizer_tasks`.
 */
function calendarSourceOf(host: AppHost): CalendarSource {
  const { supabase, tenant } = host;

  const loadCalendars = async () =>
    rowsOf<Calendar>(
      await supabase.from('organizer_calendars').select('id, name, color').eq('tenant_id', tenant.id).order(
        'created_at',
      ),
    );

  return {
    // A user is never without a calendar: the first one is made when there is none.
    async calendars() {
      const calendars = await loadCalendars();

      if (calendars.length > 0) {
        return calendars;
      }

      // Asked twice at once (the app and a card of the start page), it is still made once.
      rowsOf(
        await supabase
          .from('organizer_calendars')
          .upsert({ tenant_id: tenant.id, name: FIRST_CALENDAR, color: calendarColors.Blue }, {
            onConflict: 'tenant_id,user_id,name',
            ignoreDuplicates: true,
          }),
      );

      return loadCalendars();
    },

    events: async () =>
      rowsOf<EventRow>(
        await supabase
          .from('organizer_events')
          .select('id, calendar_id, title, starts, ends, description')
          .eq('tenant_id', tenant.id),
      ).map(eventOf),

    async saveCalendar({ id, name, color }) {
      rowsOf(await supabase.from('organizer_calendars').upsert({ id, tenant_id: tenant.id, name, color }));
    },

    async removeCalendar({ id }) {
      rowsOf(await supabase.from('organizer_calendars').delete().eq('id', id));
    },

    async saveEvent({ id, calendar, title, start, end, description }) {
      rowsOf(
        await supabase.from('organizer_events').upsert({
          id,
          tenant_id: tenant.id,
          calendar_id: calendar,
          title,
          starts: start,
          ends: end ?? null,
          description: description ?? null,
        }),
      );
    },

    async removeEvent({ id }) {
      rowsOf(await supabase.from('organizer_events').delete().eq('id', id));
    },

    tasks: async () =>
      rowsOf<TaskRow>(
        await supabase
          .from('organizer_tasks')
          .select('id, calendar_id, title, priority, due, progress')
          .eq('tenant_id', tenant.id),
      ).map(taskOf),

    async saveTask({ id, calendar, title, priority, due, progress }) {
      rowsOf(
        await supabase.from('organizer_tasks').upsert({
          id,
          tenant_id: tenant.id,
          calendar_id: calendar,
          title,
          priority,
          due: due ?? null,
          progress,
        }),
      );
    },

    async removeTask({ id }) {
      rowsOf(await supabase.from('organizer_tasks').delete().eq('id', id));
    },
  };
}
