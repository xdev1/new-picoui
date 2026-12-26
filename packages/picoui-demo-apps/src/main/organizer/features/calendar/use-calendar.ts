import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useCalendarSource } from '../../app/sources.js';
import type { AppEvent, Task } from '../../domain/calendar.js';
import { withDone } from '../../domain/calendar.js';
import { useChange } from '../../shared/use-change.js';

export { useCalendarChange, useCalendars, useEvents, useShownEvent, useTaskDone, useTasks };

/** The keys of what is cached of the calendars. */
const calendarKeys = {
  all: ['calendar'],
  calendars: ['calendar', 'calendars'],
  events: ['calendar', 'events'],
  tasks: ['calendar', 'tasks'],
} as const;

function useCalendars() {
  const source = useCalendarSource();

  return useQuery({ queryKey: calendarKeys.calendars, queryFn: () => source.calendars() });
}

/** The events of all calendars: the page chooses among them itself. */
function useEvents() {
  const source = useCalendarSource();

  return useQuery({ queryKey: calendarKeys.events, queryFn: () => source.events() });
}

/** The tasks of all calendars: the pages choose among them themselves. */
function useTasks() {
  const source = useCalendarSource();

  return useQuery({ queryKey: calendarKeys.tasks, queryFn: () => source.tasks() });
}

/** Runs a change of the calendars, the events or the tasks, which are asked again then. */
const useCalendarChange = () => useChange(calendarKeys.all);

/**
 * Shows an event as it will be before its source kept it: one the user moved stays where it was dropped, also
 * while it is saved.
 */
function useShownEvent(): (event: AppEvent) => void {
  const queries = useQueryClient();

  return (event) =>
    queries.setQueryData<readonly AppEvent[]>(
      calendarKeys.events,
      (events = []) => events.map((each) => (each.id === event.id ? event : each)),
    );
}

/** Marks a task as done or as open again: shown at once, then kept. */
function useTaskDone(): (task: Task, done: boolean) => void {
  const source = useCalendarSource();
  const queries = useQueryClient();
  const change = useCalendarChange();

  return (task, done) => {
    const changed = withDone(task, done);

    queries.setQueryData<readonly Task[]>(
      calendarKeys.tasks,
      (tasks = []) => tasks.map((each) => (each.id === changed.id ? changed : each)),
    );
    void change(() => source.saveTask(changed));
  };
}
