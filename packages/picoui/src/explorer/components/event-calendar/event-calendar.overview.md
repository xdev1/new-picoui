# Event calendar

A calendar of events: a month, a week, a day or a list, with a toolbar to move through time. The user sees an event's
details, moves and resizes events and chooses a free time for a new one.

## Live demo

A made-up team's calendar. Click an event for its details, double-click it to edit it, right-click it for its menu. Drag
it to another time, pull its end, or drag over a free time for a new event.

```html live
<ui-event-calendar
  label="Team calendar"
  view="week"
  day-start="8"
  day-end="18"
  minute-step="15"
  editable
  creatable
  show-week-numbers
></ui-event-calendar>
<p>Last event: <output>none yet</output></p>
```

```ts live
import 'picoui/event-calendar';

import { setUpTeamCalendar } from './playground/team-calendar.js';

const output = document.querySelector('output')!;

setUpTeamCalendar(document.querySelector('ui-event-calendar')!, (text) => {
  output.value = text;
});
```

Every setting to try out: the [playground](#event-calendar/playground).

## When to use

- Appointments, shifts, bookings, deadlines: what happens when, and what overlaps.
- Planning by hand: events are dragged to another day or time.

When not:

- Picking a date: the [date picker](#date-picker), in a form the [date field](#date-field).
- Records that only have a date, to be sorted and filtered: the [data table](#data-table).

## Features

- **Four views**: month, week, day and list. See [Views](#event-calendar/views).
- **Events of days and of hours**, with a color, an icon and a description. See [Events](#event-calendar/events).
- **Moving and resizing**, by the pointer, a finger or the keyboard. See [Moving events](#event-calendar/moving-events).
- **New events** at a time the user chooses. See [New events](#event-calendar/new-events).
- **Buttons of the app** in the toolbar and in the details.
- **Details** at the event, built in or the app's own. See [Details](#event-calendar/details).
- **A menu per event**, by a right click or in its details. See [Event menu](#event-calendar/event-menu).
- **Events of a server**, loaded for the days shown. See [Loaded events](#event-calendar/loaded-events).
- **Holidays and closed times** behind the events. See [Background events](#event-calendar/background-events).
- **Working hours, weekends, week numbers**. See [Working week](#event-calendar/working-week).
- **Time zones**. See [Time zone](#event-calendar/time-zone).

## An event's time

An event's `start` and `end` are texts of ISO 8601. The kind of the text says what is meant:

| Text                        | Meaning                                                        |
| --------------------------- | -------------------------------------------------------------- |
| `2026-12-23`                | A whole day. As the `end`: the last day, that day included.    |
| `2026-12-23T14:30`          | This time, wherever the user is.                               |
| `2026-12-23T14:30:00+01:00` | A moment (also with `Z`), shown in the calendar's `time-zone`. |

- Without an `end`: one day, or one hour.
- A moved event keeps its kind: a moment comes back as a moment (`…Z`). Only one dragged from the whole days to an hour,
  or the other way, becomes the other kind.

## Keyboard

| Key                      | What it does                                                                     |
| ------------------------ | -------------------------------------------------------------------------------- |
| Tab                      | Through the toolbar, then to the days, then to the events: one stop each.        |
| Arrows                   | On a day: to another day (in the hours: another time). On an event: to the next. |
| Page Up, Page Down       | On a day: a month back or on (with Shift a year); in the hours a week.           |
| Enter, Space             | On an event: its details. On a day: a new event, else the day's view.            |
| Alt + arrows             | Moves the event: by a day, a week (month) or a step of time (week, day).         |
| Alt + Shift + arrows     | Moves the event's end.                                                           |
| ContextMenu, Shift + F10 | On an event: its menu.                                                           |
| Escape                   | Gives up a drag; closes the details.                                             |

## Good to know

- It is 45em high; the app's CSS says another height (`height: 100%`). The month shows as many events a day as have room,
  the others behind "+3 more".
- It never hides an event: one outside of `day-start` and `day-end` makes the day longer.
- Events that repeat are the app's to work out: it gives each occurrence as an event, best in `load`, which knows the
  days shown.
- A finger drags after it rested on an event for a moment; before that it scrolls.
