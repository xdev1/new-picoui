# The date picker core

`createDatePicker()`: a calendar sheet without any framework and without a custom element, the base of the date fields
of any UI library. Dates, weeks, months, quarters, years and times; one, several or a range; month, year, decade and
century views; a digital time input.

The paths below are inside this folder (`src/main/components/shared/date-picker/`), unless they name another tree of
the package.

## The rules

- Vanilla: no runtime dependency, no framework, no custom element.
- Self-contained: the folder imports nothing outside itself, not even the rest of picoui (its own `withoutUndefined` in
  `utils.ts`, its own `I18nAdapter` in `api/i18n.ts`, a copy of picoui's), and the rest of picoui uses only its
  `index.ts`. A copy of the folder is all it takes to use it elsewhere (with its tests, and its messages from
  `locales/`). `boundary.server.test.ts` checks both.
- Its API is fixed: `createDatePicker` and what it gives stay as they are. picoui's elements built on it only use it; a
  wish of theirs never changes it.
- A building block, not a form field: no name, no hidden input, no `required`, no validity. A field that wraps it has
  them, in its library's way.
- Server-side rendering: `renderToString()` gives the same markup as the browser's render, as Declarative Shadow DOM;
  `render()` takes that markup over.
- Readable first: small files, one topic each; a comment says what a thing is for.
- The platform as it is: `Temporal`, `Intl` (`DateTimeFormat` with a calendar, `formatRange`, `Locale.getWeekInfo()`,
  `DisplayNames`), `Map.getOrInsertComputed`, CSS nesting, `light-dark()`, `:has()`, `:dir()`. No corrections of an
  engine's output (V8 formats a `Temporal.PlainDate` in Japanese as `2026/12`).
- picoui's conventions (`CONVENTIONS.md` of the package).
- Its users in picoui: the date field and the date picker element (`<ui-date-picker>`), with what they share
  (`shared/date-picker-props.ts`, `shared/picker-theme.ts`: its theme from picoui's). No entry exports it, only its
  types `DatePickerSelectionMode` and `DatePickerCalendarSize`.
- Its playground: the explorer's page "Date picker" (`src/explorer/components/date-picker/playground/playground.ts`).

## The API

`index.ts` exports `createDatePicker`, `createDatePickerTheme` and the types of `api/`.

- `createDatePicker(config)` gives a `DatePicker`:
  - `value`: the selection as text, to read and to set.
  - `update(properties)`: changes properties; an `undefined` key changes nothing.
  - `resetView()`: back to today's sheet.
  - `render(container)`: into the container's shadow root; the picker renders again by itself after every change.
  - `renderToString()`: the container's content, a `<template shadowrootmode="open">` with the styles.
  - `destroy()`: ends its work in the container (listeners, the `ResizeObserver`, the adapter's subscription); the
    markup stays, the value too, and `render()` works again.
- The config: the properties, and `value`, `calendar` (the calendar system), `i18n` (`I18nAdapter`), `theme` (`DatePickerTheme`), `styles` (CSS after
  the picker's), `onChange(value)`.
- `onChange` only after a change by the user, never after `value` or `update()`.
- The properties (`DatePickerProperties`), with their defaults: `selectionMode` (`date`), `maxSheetCount` (1; 1 to 3),
  `calendarSize` (`minimal`; `default`, `maximal`), `accentuateHeader`, `showWeekNumbers`, `highlightCurrent`,
  `highlightWeekends`, `disableWeekends`, `enableCenturyView` (all `false`), `minuteStep` (1; 1 to 60), `minDate`,
  `maxDate` (`Temporal.PlainDate | null`). An invalid one throws a `RangeError`, in the config and in `update()`.
- `createDatePickerTheme(theme?)`: the default theme with the given keys on top (an `undefined` key hides nothing), a
  new object each call. See "The theme".

### The selection modes

- Per unit one, several or a range: `date`, `dates`, `dateRange`; `week`, `weeks`, `weekRange`; `month`, `months`,
  `monthRange`; `quarter`, `quarters`, `quarterRange`; `year`, `years`, `yearRange`.
- With times: `dateTime`, `dateTimeRange`, `time`, `timeRange`.
- What a mode is (`model/selection-modes.ts`): its unit, its count (`single`, `multi`, `range`), whether it has times.
  A new mode is a row there.

### The value's text

- A period: `2026-12-04`, `2026-W49`, `2026-12`, `2026-Q4`, `2026`. A time: `14:30`. A date with its time:
  `2026-12-04T14:30`.
- Several periods and a range's two ends: separated by commas, in order, each once.
- A range of one period has it twice; a range that waits for its end has one entry.
- What does not fit the mode is left out, and all after it (a range keeps a valid start). `''` for none.
- A time mode always has a value (`00:00`).
- A new selection mode reads the last text again (the app's, or the user's last change).

## The layout

- `create-date-picker.ts`: the picker. It joins the parts, checks the properties, batches the renders, mounts and
  unmounts.
- `api/`: the public types (TSDoc).
- `calendar/`: what a period is and how it is named.
  - `calendar-system.ts`: `CalendarSystem`, the one type the model and the view know of a calendar.
  - `temporal-calendar.ts`: `TemporalCalendar`, its implementation on `Temporal` and `Intl`.
  - `dates.ts`: comparing days.
- `model/`: the state, without any DOM.
  - `picker-model.ts`: `PickerModel` (the view, the position, the selection, the keyboard's cell; what the app and
    the user do).
  - `sheets.ts`: `buildSheet`, a sheet as data (title, columns, cells).
  - `picker-selection.ts`: the selection and its changes. `value-text.ts`: the selection as text and back.
  - `selection-modes.ts`: the modes. `clock.ts`: the time boxes' rules.
- `view/`: the markup and the events.
  - `picker-view.ts`: `PickerView` (the whole markup, the events of the sheets).
  - `render-sheets.ts`, `time-rows.ts`: the markup of the sheets and of the time rows (with their events).
  - `html.ts`: the `html` template tag (it escapes). `update-dom.ts`: `updateDom`. `styles.ts`: the CSS.
- `themes/`: `default.ts` (`createDatePickerTheme`, the default theme).
- `texts/`: `en.ts` (the English texts), `localizer.ts` (the locale and the texts from the adapter).

## Decisions

### The calendar

- A period is named by its first day, a `Temporal.PlainDate` in the picker's calendar: a month by its first, a year
  by its New Year's Day, a decade by the first day of its first year.
- `CalendarSystem` is all that knows units, names and the value's text: `startOf`, `add`, `weekdayIndex`,
  `isWeekend`, `name`, `weekdayName`, `dateText`, `toValue`, `fromValue`, `today`, `firstDay`, `lastDay`. The model
  and the view count nothing themselves (no "twelve months", no "seven columns from Monday").
- `TemporalCalendar(id, getLocale)` works for every calendar id `Temporal` and `Intl` have (`gregory`, `persian`,
  `hebrew`, …); the tests run it with a Persian month and a Hebrew year of thirteen months.
- The picker's calendar is its config's `calendar` (an id of `Intl.supportedValuesOf('calendar')`, `gregory` by
  default; any other throws a `RangeError`). Only in the config, like the theme: the model's periods are days in that
  calendar, so another calendar is another picker. A calendar that `Temporal` does not have is another class of
  `CalendarSystem`.
- A sheet of days has room for six weeks, whatever its month has (`.grid--days`: six row tracks of equal height
  below the days of the week): a week is as high in every month, so the weeks of sheets side by side are on one
  line, and a sheet's rows do not move when its month changes.
- A week: a row of the sheet, from the locale's first day of the week (`getWeekInfo()`). It is the ISO week of its
  Thursday, and named by that week's Monday: so `2026-W12` is the same week in every locale, and a week counts to the
  month of its Thursday.
- The value's text: a day and a week as in ISO 8601, in every calendar; a month, a quarter and a year by their
  numbers in the picker's calendar.
- The years 1 to 9999 (`firstDay`, `lastDay`).
- Names come from `Intl`, in the picker's calendar whatever the locale's own. A day's cell has its number alone, in
  the locale's digits (`Intl` would add the word for "day" in some languages).
- The locale and the texts are read from the adapter at every use, never kept: a new language is a render.

### The model

- A view shows the periods of one unit (the cells) of a period of a larger one (the sheet): days of a month, months
  or quarters of a year, years of a decade, decades of a century. One builder for all of them (`buildSheet`).
- The view of a mode's unit is its home (`month` for days and weeks, `year` for months and quarters, `decade` for
  years). A cell there chooses; a cell of a view above leads down a view.
- The selection is immutable: `periods` and two `times`. A range is `[]`, `[start]` or `[start, end]`.
- A time can be set before its date: it enters the value with the date.
- The sheets: as many as fit side by side (`fitSheets`, from the width), at most `maxSheetCount`; all of them until
  measured (also on the server). No day twice: only the first sheet shows the days before, only the last the days
  after.
- The tab stop, one cell: the keyboard's, else the first chosen one, else the period the user came up from, else
  today's, else the first enabled one. A disabled cell only when all are.
- The keys, as in WAI-ARIA's date picker: arrows by a cell, Home and End in the row, Page Up and Page Down by a
  sheet (with Shift by a year). An arrow skips disabled cells and stops at the min. and max. day; a page goes back to
  the nearest enabled cell. The sheets follow the keyboard, by as few sheets as needed.

### The view

- The markup is a string, the same in the browser and on the server. `updateDom` brings the DOM up to date in place:
  an element that is the same stays, so the focus, a typed text and a click between its mouse down and up survive a
  render.
- The events are handled on the one element the picker renders into (`.base`); what the user can act on says so in
  the markup (`data-action`: `previous`, `next`, `parent`, `cell`, `meridiem`; `data-date`, `data-sheet`,
  `data-slot`, `data-part`).
- Every action of the user runs through `perform()` (`create-date-picker.ts`): the action, a render, and `onChange`
  if the value changed.
- Renders are batched: all changes of a moment are one render, in a microtask. `render()` itself renders at once.
- One `AbortController` per mount: `destroy()` and a second `render()` end everything of the first.
- The server's markup is taken over: the same elements; its `<style>` goes for the stylesheet all pickers share
  (`adoptedStyleSheets`, one per `styles` text).
- An arrow that leads nowhere stays, `aria-disabled` and dimmed: it keeps the focus.
- A grid as in WAI-ARIA's date picker (`role="grid"`, rows, column headers, `aria-selected`, `aria-current`), named
  by its title; a live region names the sheets, and changes only when they do.
- The time boxes: digits only; a typed number is taken when the user is done with the box; arrows up and down and
  the wheel (only on the focused box) step it, the minute by `minuteStep`.
- A date-time range's two times are side by side below the sheets, each with its date, AM and PM one above the
  other: they fit into the width of one sheet.

### The CSS

- Every size in `em`, on the base of `.base`'s font size (the theme's `fontSize`; the default theme's is the only
  `rem`). A sheet is at least `SHEET_WIDTH_EM` (17.5em) wide, in every mode.
- Between two sheets a thin line, with room on both sides of it for the days (`0.5em` each; the headers reach it).
- A range is a bar per row, by CSS alone: filled cells side by side lose the corners between them. A week mode fills
  the row under the pointer.
- From right to left the arrows are mirrored (`:dir(rtl)`); the keys left and right swap.

### The theme

- `DatePickerTheme` (`api/theme.ts`): CSS values, a key per part and state, named `<area><state><cssProperty>`: the
  whole picker's (no area), the `header…` (`headerAccentuated…`: the bar of `accentuateHeader`) and the `cell…`.
- Only in the config: a picker has its theme for good; another theme is another picker (with the value of the one
  before, in the same container).
- The default theme (`createDatePickerTheme()`): the page's text and font, a nearly black accent. Its colors are
  `light-dark()` values: the picker follows the page's `color-scheme`.
- The stylesheet's source has a place per value, `var(--param-…)`, the key in kebab-case
  (`--param-cell-hover-text-color` is `cellHoverTextColor`). `styleTextOf` puts the theme's values in before the
  browser sees the CSS: the picker defines and reads no custom property.
- A theme without the key of a place throws a `TypeError`, when the picker is made.
- One stylesheet per text (the theme's values and the `styles`), shared: two themes with the same values are one.
- The time rows have no keys of their own: a time's box is filled like a cell (`cellHighlighted…`, under the pointer
  `cellHover…`, with the focus `cellInRange…`), the chosen half of the day like a selected cell.
- The text follows the fill: inside a range, and in a week mode's row under the pointer, it has `cellHoverTextColor`.
- The focus ring of the bar's buttons has `headerAccentuatedTextColor`: one in the bar's own color would not show.

### The texts

- The English texts (`texts/en.ts`) are the master. In the adapter: the namespace `ui`, the key with the prefix
  `datePicker` (`navNextMonth` is `datePickerNavNextMonth`); `null` from the adapter: the English text.
- Their MessageFormat 2 messages are in the package's `locales/en.json` and `de.json`, with picoui's;
  `texts.test.ts` checks that they match the master.
- Without an adapter, or with an invalid locale: `en-US`.

## The tests

- In `src/test/components/shared/date-picker/`, a file per module (`sheets.test.ts` tests `model/sheets.ts`);
  `create-date-picker.test.ts` the whole picker in jsdom, `render-to-string.server.test.ts` without a DOM.
- Run with the package's (`npm test`).
- Today is fixed in a test by `vi.spyOn(Temporal.Now, 'plainDateISO')`.
- `npm run loc` of the package counts the picker as a part of its own ("date picker").
