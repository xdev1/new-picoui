import type { CalendarEvent } from 'picoui/react';

export type { AgendaSection, AppEvent, Calendar, CalendarSource, Task, TaskFilter };
export { agendaOf, calendarColors, coloredEvents, isDone, isDue, newEvent, newTask, tasksOf, withDone };

/** One of the user's calendars; its events and tasks have its color. */
type Calendar = {
  id: string;
  name: string;
  color: string;
};

/** An event of a calendar: picoui's, its color the calendar's (`coloredEvents`), so a source keeps none. */
type AppEvent = CalendarEvent & {
  calendar: string;
};

/**
 * Where the calendars and their events are kept. The app's host gives it; a function that fails rejects with an
 * `Error` whose message is for the user.
 */
type CalendarSource = {
  /** The user's calendars, in the order they were made; never none. */
  calendars(): Promise<readonly Calendar[]>;
  /** The events of all calendars. */
  events(): Promise<readonly AppEvent[]>;
  /** Keeps a new or a changed calendar. */
  saveCalendar(calendar: Calendar): Promise<void>;
  /** Removes a calendar with its events and its tasks. */
  removeCalendar(calendar: Calendar): Promise<void>;
  /** Keeps a new or a changed event: its calendar, title, start, end and description. */
  saveEvent(event: AppEvent): Promise<void>;
  removeEvent(event: AppEvent): Promise<void>;
  /** The tasks of all calendars. */
  tasks(): Promise<readonly Task[]>;
  /** Keeps a new or a changed task. */
  saveTask(task: Task): Promise<void>;
  removeTask(task: Task): Promise<void>;
};

/** The colors a calendar may have, by their names; each readable in both color schemes. */
const calendarColors = {
  Blue: 'light-dark(#1c6fc4, #74c0fc)',
  Green: 'light-dark(#2b8a3e, #69db7c)',
  Orange: 'light-dark(#d9480f, #ffa94d)',
  Pink: 'light-dark(#a61e8c, #f29fdc)',
  Red: 'light-dark(#c92a2a, #ff8787)',
  Violet: 'light-dark(#6741d9, #b197fc)',
  Teal: 'light-dark(#0b7285, #66d9e8)',
  Gray: 'light-dark(#495057, #ced4da)',
} as const;

/** The events, each in its calendar's color; those of the hidden calendars and of none are left out. */
function coloredEvents(
  events: readonly AppEvent[],
  calendars: readonly Calendar[],
  hidden: readonly string[] = [],
): readonly AppEvent[] {
  const colors = new Map(calendars.map(({ id, color }) => [id, color]));

  return events.flatMap((event) => {
    const color = colors.get(event.calendar);

    return color === undefined || hidden.includes(event.calendar) ? [] : [{ ...event, color }];
  });
}

/** A new event of a calendar, not saved yet: at the given time, else on the given day from nine to ten. */
const newEvent = (calendar: string, day: string, time?: { start: string; end: string }): AppEvent => ({
  id: crypto.randomUUID(),
  calendar,
  title: '',
  start: time?.start ?? `${day}T09:00`,
  end: time?.end ?? `${day}T10:00`,
});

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

/** The task done, or open again: then nothing of it is done. */
const withDone = (task: Task, done: boolean): Task => ({ ...task, progress: done ? 100 : 0 });

/** A new task of a calendar, not saved yet. */
const newTask = (calendar: string): Task => ({
  id: crypto.randomUUID(),
  title: '',
  calendar,
  priority: 'normal',
  progress: 0,
});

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
