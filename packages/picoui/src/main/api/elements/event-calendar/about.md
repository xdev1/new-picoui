# The event calendar

- `EventCalendarElement` (`<ui-event-calendar>`): a calendar of events: a month, a week, a day or a list, with a
  toolbar to move through time. To pick a date is the date picker's, not this. No dependency; `Temporal` and `Intl`.
  Rendered with `shared/vdom/` (JSX) into its shadow root.
- The app owns the events; the element keeps only what the user looks at (`view`, `date`, `selected`: properties it
  sets itself, each with an event).

## The events

- `events` (`CalendarEvent`): `id`, `title`, `start`, `end?`, `description?`, `icon?`, `color?`, `fixed?`,
  `background?`. The text of `start` says what kind an event is, there is no `allDay`:
  - `2026-12-23`: whole days; `end` is the last day, included (as a user says it).
  - `2026-12-23T14:30`: that time on the clock, whatever the time zone.
  - `…Z` or with an offset: a moment, shown in `timeZone` (`time-zone`; `''`: the browser's).
  - Without an `end`: one day, one hour.
  - An invalid text: the event is left out, with a warning.
- A time of 24 hours or more is a bar among the whole days. An event that ends at midnight is not on the next day.
- `color`: any CSS color, as the `color` of the event's element; its ground, its bar and its dot are mixed from it,
  its texts keep the theme's color, so every color is readable in both color schemes. None: the accent.
- `background`: a tint behind the others with its title (a holiday, a closed time), not to be chosen or moved.
- `load` (`(range, signal)`): the events of the days shown, beside `events`; asked when other days show and on
  `reload()`, the request before aborted. What was loaded stays until the new events come. A failed load: a line with
  "Try again"; the error is logged (`console.error`).
- Recurring events are the app's: `load` has the range, so a server (or a library) gives each occurrence as an event.
- No event is ever hidden without a sign: what does not fit into a month's day is "+3 more", a popover of all the
  day's events; an event outside `dayStart` and `dayEnd` extends the hours.

## The views

- `view` (`EventCalendarView`: `month` by default, `week`, `day`, `list`), `views` (which the user may choose, in
  their order; one: no choice), `date` (a day of what is shown; `''`: today).
  - `month`: whole weeks from the locale's first day; as many lines of events as the height has room for.
  - `week`, `day`: whole days in a row on top (at most four lines), the hours below: `dayStart` and `dayEnd`; they
    scroll, at first to 7 o'clock, and fill the height where they are few. Events at the same time share the width. A
    strip at the day's end stays free, to create an event beside the others. A line for the time it is now.
  - `list`: the month's events, day by day.
- `hideWeekends` (the locale's weekend; not in the list), `showWeekNumbers` (ISO 8601, a row's Thursday, like the date
  picker's).
- The toolbar: "Today", back and forward, the title (a button that opens this package's date picker), the views (a
  segmented radio group, a menu button in a calendar narrower than `44em`), the slot `actions`. Every move by the user
  fires `viewchange` (a plain `Event`; the app reads `view` and `date`).
- A click on a day's number shows that day, where `views` has it.
- `45em` high, or as high as the app says; only the inside scrolls. A narrow week scrolls sideways, its hours stay.

## Choosing, moving, creating

- A click on an event fires the cancelable `select` (`detail.id`), then `selected` is its id and its details show in a
  popover at it: title, time, description. The slot `details` replaces them, `details-actions` is a row of buttons
  below. Canceled: the app shows its own, e.g. a dialog. `toggle` (a plain `Event`) when the user opens or closes the
  details.
- `eventMenu` (`(event) => MenuEntry[]`, `null` by default): the entries of an event's menu, the menu button's. A
  function, not a field of the event: events are plain data, from a server and back to it.
  - This package's context menu around the calendar: the right click, the ContextMenu key and Shift+F10 on an event, in
    every view and in the popover of a day. Asked right before it opens; no entries, or no event below: the browser's
    own menu.
  - The same entries behind a ⋯ in the details' corner, also with the app's own details: for a finger, whose long press
    drags. Asked once while the details are open.
- `editable`: the user drags an event to another time, day or between the whole days and the hours, and pulls its end;
  in steps of `minuteStep` (a divisor of 60). Escape gives a drag up. Not a `fixed` event.
  - `change` (cancelable; `detail.event`, `detail.previous`), before anything changed. Not canceled, the element puts
    the moved event in place of the old one in `events`, so markup alone works.
  - The texts stay of their kind: a moment comes back as a moment (`…Z`).
- `creatable`: a press on a free place (an hour, a day), or a stretch, fires `create` (`detail.start`, `detail.end`:
  days, or times without an offset as the calendar shows them). The element adds nothing. A press that closes a popover
  creates nothing.
  - It fires after the press is over: the browser closes at its end every popover opened during it, so also the
    details an app opens for the new event.
- A finger drags after a rest of 350 ms; before that it scrolls. At an edge of the scrolled area a drag scrolls it.

## The keyboard

- One tab stop for the events: the arrows, Home and End move through them, Enter opens the details. Alt with an arrow
  moves the event, Alt+Shift its end; the calendar follows an event that leaves what is shown.
- One for the places: a day of the month, a time of the week (only with `creatable`, seen with its focus): arrows, Page
  Up and Page Down; Enter creates an event there, or without `creatable` opens the day.
- An event is a button, named by its title, its time and its description; a move and a change of the dates shown are
  announced (`role="status"`).

## The rest

- The look from the package's theme, no keys of its own. Parts: `toolbar`, `title`, `event`, `details`. `label`: the
  calendar's name for assistive tech. Texts: the keys `calendar…`.
- Its controls are this package's (`internal-event-calendar-button-<n>`, `-context-menu-`, `-date-picker-`, `-menu-button-`,
  `-popover-`, `-radio-group-`).
- Its two popovers are `popover="auto"`, shown with their source, so placed at it by CSS anchor positioning. While the
  browser closes one, the element leaves it alone, and syncs it with its state once it is closed.
- Files of `src/main/components/event-calendar/`: `event-calendar-element.tsx`; without DOM `dates.ts` (texts and
  times, the days of a view), `layout.ts` (the bars of a row, the blocks of a day), `formats.ts` (`Intl`);
  `event-loads.ts` (the loads), `pointer-drag.ts` (a press: a drag or not); the views `month-view.tsx`,
  `time-view.tsx`, `list-view.tsx`, with `event-parts.tsx` and `view-context.ts` shared; `styles.ts`.
- Not in it: resources (a column or a line per room or person), a timeline, a year, several calendars to switch, dragging
  from outside, events that repel each other, printing, until a page needs them.
- React: `EventCalendar` (`events`; `view`, `date`, `selected` controlled only when given; `details`, `detailsActions`,
  `actions`; `onSelect(id, event)`, `onToggle(selected)`, `onCreate(detail)`, `onChange(event, previous)`,
  `onViewChange(view, date)`, `ref`); on the server nothing. Vue: `EventCalendar`, `v-model:events`, `v-model:view`,
  `v-model:date`, `v-model:selected`, `@select`, `@create`, `@change`, its slots `details`, `details-actions`,
  `actions`.
- Tests: `src/test/components/event-calendar/` (`dates.test.ts`, `layout.test.ts`, `event-calendar.test.ts`;
  `event-calendar.browser.test.ts`: the pointer, the popovers, the sizes), `src/test/react/event-calendar.test.tsx`,
  `src/test/vue/elements.test.ts`. Explorer: the page "Event calendar" in "Data"
  (`src/explorer/components/event-calendar/event-calendar.md`, see "Pages written in Markdown"; its `data.ts`, its
  made-up server `server.ts`).
