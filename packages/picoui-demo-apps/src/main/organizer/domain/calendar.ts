import type { CalendarEvent } from 'picoui/react';

export type { AgendaSection, AppEvent, Calendar, Task, TaskFilter };
export { agendaOf, isDue, tasksOf };

/** One of the user's calendars; its events and tasks have its color. */
type Calendar = {
  id: string;
  name: string;
  color: string;
};

/** An event of a calendar: picoui's, its color the calendar's. */
type AppEvent = CalendarEvent & {
  calendar: string;
};

type Task = {
  id: string;
  title: string;
  calendar: string;
  priority: 'high' | 'normal' | 'low';
  /** A day (`2026-12-23`); left out: none. */
  due?: string;
  /** How much of it is done, in percent. */
  progress: number;
};

/** Which tasks show: like Thunderbird's list of them. */
type TaskFilter = 'open' | 'today' | 'week' | 'overdue' | 'completed' | 'all';

/** A part of the today pane: a time and the events in it. */
type AgendaSection = {
  title: string;
  events: readonly AppEvent[];
};

const isDone = (task: Task) => task.progress === 100;

/** Whether an open task is due on that day or was before. */
const isDue = (task: Task, today: string) => !isDone(task) && task.due !== undefined && task.due <= today;

const dayAfter = (day: string, days: number) => Temporal.PlainDate.from(day).add({ days }).toString();

/** The tasks a filter shows, the next due first, those without a day last. */
function tasksOf(tasks: readonly Task[], filter: TaskFilter, today: string): readonly Task[] {
  const weekEnd = dayAfter(today, 7);

  const matches: Readonly<Record<TaskFilter, (task: Task) => boolean>> = {
    open: (task) => !isDone(task),
    today: (task) => isDue(task, today),
    week: (task) => isDue(task, weekEnd),
    overdue: (task) => isDue(task, dayAfter(today, -1)),
    completed: isDone,
    all: () => true,
  };

  return tasks
    .filter(matches[filter])
    .toSorted((one, other) => (one.due ?? '9999').localeCompare(other.due ?? '9999'));
}

// Whether an event is on one of these days (as texts, days compare like dates); each day it lasts counts.
const isBetween = (event: AppEvent, first: string, last: string) =>
  event.start.slice(0, 10) <= last && (event.end ?? event.start).slice(0, 10) >= first;

/** What the today pane shows: the events of today, of tomorrow and of the five days after, each event once. */
function agendaOf(events: readonly AppEvent[], today: string): readonly AgendaSection[] {
  const sorted = events.toSorted((one, other) => one.start.localeCompare(other.start));
  const tomorrow = dayAfter(today, 1);
  const isToday = (event: AppEvent) => isBetween(event, today, today);
  const isTomorrow = (event: AppEvent) => !isToday(event) && isBetween(event, tomorrow, tomorrow);

  return [
    { title: 'Today', events: sorted.filter(isToday) },
    { title: 'Tomorrow', events: sorted.filter(isTomorrow) },
    {
      title: 'Soon',
      events: sorted.filter((event) =>
        !isToday(event) && !isTomorrow(event) && isBetween(event, dayAfter(today, 2), dayAfter(today, 6))
      ),
    },
  ];
}
