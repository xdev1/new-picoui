import type { IconContent } from '../../common/icon.js';
import type { MenuEntry } from '../../common/menu.js';

export type {
  CalendarChangeDetail,
  CalendarCreateDetail,
  CalendarEvent,
  CalendarEventLoader,
  CalendarEventMenu,
  CalendarRange,
  CalendarSelectDetail,
  EventCalendarElement,
  EventCalendarView,
};

/**
 * A calendar of events: a month, a week, a day or a list of them, with a toolbar to move through
 * time. The user chooses an event to see its details, moves and resizes events and creates new
 * ones. To pick a date it is the date picker, not this.
 *
 * @tagname ui-event-calendar
 * @slot details - The details of the selected event, shown at it, in place of the built-in ones
 *   (its title, its time, its description).
 * @slot details-actions - Below the details, whichever show: a row of buttons, e.g. "Edit".
 * @slot actions - The toolbar's end: the app's own buttons.
 * @csspart toolbar - The line above the calendar.
 * @csspart title - What is shown, e.g. "December 2026"; a button that opens a date picker.
 * @csspart event - An event, in every view.
 * @csspart details - The popover with the selected event's details.
 * @fires {CustomEvent<CalendarSelectDetail>} select - The user chose an event (`detail.id`);
 *   canceled, it is not selected and no details show: the app shows its own, e.g. a dialog.
 * @fires {Event} toggle - The user opened or closed an event's details; `selected` has its id, or
 *   `''`.
 * @fires {CustomEvent<CalendarCreateDetail>} create - The user chose a free time for a new event
 *   (only with `creatable`). The element adds none itself.
 * @fires {CustomEvent<CalendarChangeDetail>} change - The user moved or resized an event (only with
 *   `editable`); canceled, it stays where it was.
 * @fires {Event} viewchange - The user went to another date or view; `date` and `view` have it.
 */
declare class EventCalendarElement extends HTMLElement {
  /**
   * The events, in any order. An event the user moved is replaced in it by the moved one.
   *
   * @default []
   */
  events: readonly CalendarEvent[];

  /**
   * Loads the events of the days shown, whenever others are shown; they show beside `events`.
   * `null`: none.
   *
   * @default null
   */
  load: CalendarEventLoader | null;

  /**
   * Gives the entries of an event's menu: opened by a right click, the ContextMenu key or Shift+F10
   * on the event, and by a button in its details. Asked anew each time the menu or the details
   * open; none: no menu for this event. `null`: no menus.
   *
   * @default null
   */
  eventMenu: CalendarEventMenu | null;

  /**
   * What is shown: a `month`, a `week`, a `day`, or the month's events as a `list`.
   *
   * @default 'month'
   * @attr view
   * @reflect
   */
  view: EventCalendarView;

  /**
   * The views the user may choose from, in this order; with fewer than two, no choice.
   *
   * @default ["month","week","day","list"]
   */
  views: readonly EventCalendarView[];

  /**
   * A day of what is shown (`2026-12-23`); `''`: today.
   *
   * @default ''
   * @attr date
   * @reflect
   */
  date: string;

  /**
   * The id of the event whose details show; `''`: none.
   *
   * @default ''
   * @attr selected
   * @reflect
   */
  selected: string;

  /**
   * Whether the user may move and resize the events (not those that are `fixed`).
   *
   * @default false
   * @attr editable
   * @reflect
   */
  editable: boolean;

  /**
   * Whether the user may choose a free time for a new event: a click, or a stretch of time.
   *
   * @default false
   * @attr creatable
   * @reflect
   */
  creatable: boolean;

  /**
   * The first hour the week and the day show, 0 to 23. An event before it still shows: the day
   * starts earlier then.
   *
   * @default 0
   * @attr day-start
   * @reflect
   */
  dayStart: number;

  /**
   * The hour the week and the day end with, 1 to 24. An event after it still shows: the day ends
   * later then.
   *
   * @default 24
   * @attr day-end
   * @reflect
   */
  dayEnd: number;

  /**
   * The step in minutes by which times are chosen, moved and resized: a divisor of 60.
   *
   * @default 30
   * @attr minute-step
   * @reflect
   */
  minuteStep: number;

  /**
   * Whether the weekend (the locale's) is left out of the month and the week. The list shows it.
   *
   * @default false
   * @attr hide-weekends
   * @reflect
   */
  hideWeekends: boolean;

  /**
   * Whether the month and the week show the number of the week (ISO 8601).
   *
   * @default false
   * @attr show-week-numbers
   * @reflect
   */
  showWeekNumbers: boolean;

  /**
   * The time zone the events with an offset are shown in, and that says when it is now
   * (`Europe/Berlin`); `''`: the browser's.
   *
   * @default ''
   * @attr time-zone
   * @reflect
   */
  timeZone: string;

  /**
   * The calendar's name for assistive tech; `''`: "Calendar".
   *
   * @default ''
   * @attr label
   * @reflect
   */
  label: string;

  /** Loads the events of the days shown again, by `load`. */
  reload(): void;
}

/** What the event calendar shows: a month, a week, a day, or a month's events as a list. */
type EventCalendarView = 'month' | 'week' | 'day' | 'list';

/**
 * An event of the calendar. Its `start` says what kind it is:
 *
 * - `2026-12-23`: an event of whole days.
 * - `2026-12-23T14:30`: at this time, whatever the time zone.
 * - `2026-12-23T14:30:00+01:00` or `…Z`: a moment, shown in the calendar's time zone.
 */
type CalendarEvent = {
  /** Unique among the events shown. */
  id: string;
  title: string;
  start: string;
  /**
   * Of the same kind as `start`: the last day of whole days (that day included), or the time it
   * ends. Left out: one day, or one hour.
   */
  end?: string;
  /** A second line, e.g. the place; also in the details. */
  description?: string;
  /** Before the title; left out: none. */
  icon?: IconContent;
  /** A CSS color (`#2b8a3e`, `light-dark(…)`); left out: the theme's accent. */
  color?: string;
  /** Not to be moved or resized, also in an `editable` calendar. */
  fixed?: boolean;
  /**
   * A ground behind the others in place of an event: a holiday, a time that is closed. Not to be
   * chosen or moved.
   */
  background?: boolean;
};

/** The days the calendar shows, the first and the last one (`2026-12-01`), both included. */
type CalendarRange = { start: string; end: string };

/** Gives the events of some days; `signal` is aborted when they are no longer needed. */
type CalendarEventLoader = (
  range: CalendarRange,
  signal: AbortSignal,
) => readonly CalendarEvent[] | Promise<readonly CalendarEvent[]>;

/** Gives the entries of an event's menu; an empty list: the event has none. */
type CalendarEventMenu = (event: CalendarEvent) => readonly MenuEntry[];

/** The detail of `select`: the event the user chose. */
type CalendarSelectDetail = { id: string };

/**
 * The detail of `create`: the chosen time, as an event has it: two days (`2026-12-23`, the last one
 * included) or two times as the calendar shows them (`2026-12-23T14:30`), without an offset.
 */
type CalendarCreateDetail = { start: string; end: string };

/** The detail of `change`: the event with its new `start` and `end`, and as it was. */
type CalendarChangeDetail = { event: CalendarEvent; previous: CalendarEvent };
