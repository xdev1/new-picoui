# The date picker

The date picker of `@local/picoui`, in a folder of its own beside the date field, its only user here
(`src/main/components/date-field/date-picker/`; the paths below are inside it unless they name another tree). Its own
entry (`@local/picoui/date-picker`), theme (`DatePickerTheme`) and texts (namespace `datePicker`), nothing of the
provider.

A date picker without any framework and without a custom element (`createDatePicker()`): dates, weeks, months, quarters, years and times, one, several or
a range, in month, year, decade and century views, with a digital time input.

The main rule of the date picker: it stays vanilla JavaScript, without any runtime dependency (no Lit, no lit-html, no
framework) and without a custom element, so it can be embedded in any UI library, and it supports server-side rendering
(Declarative Shadow DOM: its virtual DOM renders to a string too). A change that breaks one of them is not an option.

It stays extractable as a package of its own: its folder imports nothing outside itself (not even
`components/shared/`), and the rest of `@local/picoui` uses only its `index.ts`
(`src/test/components/date-field/date-picker/boundary.server.test.ts` checks both). Extracting it: the folder, its
tests, demo, translations and docs page back into a package, and the date field's import of its entry.

## Conventions

The general rules (`packages/ai`, always copied along with `@local/picoui`). Read them before changing anything
here; they apply to the date picker:

@../../../../../../ai/instructions/common/general.md
@../../../../../../ai/instructions/common/typescript.md
@../../../../../../ai/instructions/frontend/general.md
@../../../../../../ai/instructions/frontend/css.md
@../../../../../../ai/instructions/frontend/i18n.md

This repository's rules for it:

- Tier 1 (for any stack): no UI library, no i18n library (an `I18nAdapter`). A tier-2 package may depend on it, never
  the other way round.
- Its default look follows the design language (`ui.css`, its `ui-*` values; the cells and options `5px`, like
  buttons). The `--ui-*` tokens only in its demo, never in its code.

## Working rules

- Always add behavior details we decide (also small ones) to this file, in the same step as the code.
- `api/`: the API types only. `base.ts` (`DatePicker`, `DatePickerConfig`, `DatePickerProperties`,
  `DatePickerSelectionMode`, `DatePickerCalendarSize`), `texts.ts` (`DatePickerTextKey`, `DatePickerParams`),
  `i18n.ts` (a verbatim copy of the types in `frontend/i18n.md`), `theme.ts` (`DatePickerTheme`).
- The user's documentation: `docs/date-picker.mdx` (of the package), its page on the documentation site (see `packages/docs/AGENTS.md`): what
  it is, live examples (`docs/date-picker-example.astro`: a picker with its config as props, its value below it), the
  requirements, a quick start, the selection modes, the look, the languages, server-side rendering, and the API
  tables (`<ApiReference package="picoui" entries={['./date-picker']} />`, from TypeDoc's JSON of the entry; the package's `typedoc.json`, the properties
  in their declared order). A change of the public API changes the page and the TSDoc comments too, in the same step.

## Stack

- TypeScript (strict), Vanilla, in the shadow DOM of the app's container; no runtime
  dependencies.
- Dates are Temporal's (`Temporal.PlainDate`, `PlainTime`): no `Date` anywhere. A day has no time zone, the
  arithmetic keeps a day within its month (`add({ months: 1 })`), and `Intl` formats them as they are. So the date picker
  needs Temporal: the browsers it supports have it, and a server rendering it (`renderToString`) needs Node 26 or newer
  (the package's `engines`), or another runtime with Temporal. No polyfill (it would be a runtime dependency). TypeScript's types:
  `lib: ESNext` (the `Intl` overloads for Temporal are there, not in `ESNext.Temporal` alone).
  - Temporal's arithmetic wherever there is some: days and months by `PlainDate` and `PlainYearMonth` (`add`,
    `subtract`, `daysInMonth`, `dayOfWeek`; a sheet's previous and next month, the min. and max. by
    `PlainYearMonth.compare`), no `year * 12 + month`. Years, decades and centuries stay plain numbers: Temporal has
    no type for them, and the arithmetic is one addition.
  - Every month counts from 1 (1 to 12), like Temporal's and the value's (`2026-03`): the items', the view's, the
    keyboard's positions and a sheet's `previous` and `next`; a quarter by its first month (1, 4, 7, 10). No
    conversions (a count from 0 beside Temporal's is an easy bug: a month off).
  - Other calendar systems (Persian, …) are Temporal's too (`withCalendar`): the way to add one (not done).
- No virtual DOM: the view renders HTML strings (`view/html.ts`: the tagged template `html`, which escapes every value
  except markup of its own, and `attr` for an attribute that may be left out). The same string for the browser and the
  server (`renderToString`), so the two never differ.
  - A render replaces the target's markup (`innerHTML`); fast enough for the few hundred nodes of a sheet, also on
    every hover.
  - The events are handled by one listener per kind on the target (event delegation), which stay across renders: the
    elements say what they are by `data-action`, `data-index`, `data-slot` and `data-part`.
  - A focused digit box keeps its focus, its selection and its typed text not yet taken (a draft) across a render; a
    step or a taken number shows the new time.
- Tests: Vitest, in `src/test/components/date-field/date-picker/`: jsdom, and plain Node for the server rendering, the
  default theme and the boundary (`*.server.test.ts`).
- `npm run loc` of the package counts it as a part of its own ("date picker").

## Layout

- `core/`: no DOM.
  - `calendar.ts`: the `Calendar` type (the sheets of a calendar system); `gregorian-calendar.ts` its only one.
  - `calendar-locale.ts`: formatting by `Intl` (cached formatters), and the first day of the week and the weekend by
    `Intl` too (`Intl.Locale.prototype.getWeekInfo()`, cached; a locale without a region takes its likely one, `de` is
    `DE`, and a locale's own first day counts, `en-US-u-fw-mon`).
  - `selection-modes.ts`: per mode its select type (single, multi, range), first view, kind (calendar, time,
    calendar+time) and unit.
  - `value.ts`: the value's text: read per mode (`parseValue`), the key of an item (`keyOf`), the sheet that shows a
    key (`positionOfKey`); `texts.ts`: the localizer.
  - `gregorian-calendar.ts`: the decade and the century sheet share their items (`#spans`: twelve spans of a year or a
    decade), all three upper sheets their `previous` and `next` (`neighbourSheets`).
- `view/`: one topic per file.
  - `date-picker-view.ts` (`DatePickerView`): what is shown (the view, its position, the sheets), the navigation, the
    keyboard and the events of the sheets; it wires the others together.
  - `selection.ts` (`Selection`): what is chosen (the keys, the times, whether a range is complete) and the value's
    text; no DOM.
  - `sheets.ts` (`renderSheets`): the headers, grids and cells, from a context the view gives.
  - `time-input.ts` (`TimeInput`): the time rows, rendered and with their own events (typing, arrows, wheel, AM/PM).
  - `keyboard.ts` (`keyMove`): where a key moves (WAI-ARIA's date picker), skipping disabled items; the view moves the
    sheets and the focus.
  - `positions.ts`: the keyboard's positions (`positionId`, `shiftItem`, `shiftSheet`); `focus.ts`: the focus kept
    across a render.
  - `html.ts` (`html`, `attr`, `classMap`), `icons.ts`, `styles.ts` (the CSS with the theme's `var(--param-…)`
    placeholders, filled by `getStyleText`).
- `themes/default.ts`: `createDatePickerTheme` and the default theme (internal `DEFAULT_THEME`).
- `picker/`: `createDatePicker` (the properties, their checks, the render scheduling, the shadow root).
- `src/demo/date-picker/` (of the package): `date-picker-demo.ts` (`DatePickerDemo`, a light DOM element, exported and not registered): the picker as a card with its value below, the controls in a column beside it, their
  labels right-aligned before them (native selects and checkboxes, the checkboxes in two columns; the weekend and week options only for the modes made of days). The min. and max. dates are
  date fields of the demo (`date-field.ts`, `DemoDateField`, registered as `<date-picker-demo-date-field>`): a
  read-only text box and a button that open this picker in a popover; not in a `<label>` (a click in the popup would
  reach the label, which clicks the input again). Its "Locale"
  select overrides the page's language for the picker (the demo's adapter, `setDemoLocale`; `ar-SA` right to left).
  The "Date picker" tab of the package's demo (`npm run dev` inside the package, `<ui-date-picker-demo>`); on
  the root page under Internals › Data › "Date picker".

## Behavior (decided)

- `createDatePicker(config)`: the config has the properties, `value` (the start), `i18n`, `theme`, `styles` (CSS
  after the picker's own) and `onChange(value)`. No custom element: the app renders it into any container (a `<div>`), and the
  picker brings no tag of its own.
- `render(container)`: into the container's shadow root (the one the server's Declarative Shadow DOM created, else a
  new open one), with the stylesheet adopted (one per `styles`, shared); then again by itself after every change.
  `renderToString()`: the container's content, `<template shadowrootmode="open"><style>…</style>…</template>`, which
  the app puts into its container's tag on the server. `destroy()` ends the renders and the i18n subscription.
- No theme of a UI library: it belongs to that library's tier-2 package (the Mantine one:
  `createMantineDatePickerTheme()` of `@local/mantine-kit/themes`, which the kit's `DatePickerField` uses).
- The look: `theme` (`DatePickerTheme`, CSS values, `<area><state><cssProperty>` like every package's), the default
  the design language's (`createDatePickerTheme()`; one of its own: `createDatePickerTheme({ cellSelectedBackgroundColor:
  … })`). Script puts its values into the stylesheet's `var(--param-…)` placeholders (`cell-selected-background-color`
  is `cellSelectedBackgroundColor`): the picker defines and reads no custom properties. One stylesheet per theme and
  `styles` text, shared (`adoptedStyleSheets`). Only in the config: a new theme is a new picker (the demo's "Theme"
  select does that). The rounded fill of a cell is its `::before` (`buttonBorderRadius`); where two filled cells touch,
  the joined-edge classes square the shared corners of that layer.
- `update(properties)`: changes properties, an `undefined` changes nothing. An invalid one throws a `RangeError` (also
  in the config): a selection mode or calendar size not known, a minute step not a whole number from 1 to 60, a min. or
  max. date that is no `Temporal.PlainDate`.
- `minDate`, `maxDate`: `Temporal.PlainDate | null`; anything else throws a `RangeError`.
- `minuteStep`: a whole number from 1 to 60, `1` by default.
- Weeks: a week is always a row, from the locale's first day (Monday in Germany, Sunday in the US), also in the week
  modes, where a click selects the row. Its number (the row header with `showWeekNumbers`, and the value's
  `2026-W12`) is the ISO 8601 week of the row's Thursday (Temporal's `weekOfYear` and `yearOfWeek`): exactly the ISO
  week where weeks start on Monday; where they start on Sunday, the row is one day before it (Sunday to Saturday), the
  number the one of the ISO week that holds most of its days. No property for another numbering (see the todo).
- The year view: each month (and quarter) has its year small and lighter above it, both centred (`.cal-cell-year`):
  easier to read with several sheets, where each cell says its year without a look at the title.
- `maxSheetCount`: the most sheets side by side, a whole number from 1 to 3 (1 by default): consecutive sheets of the
  view (two months, two years, two decades), the first at the view's position (`value` sets it); the time rows go
  under all of them.
  - As many as fit: a `ResizeObserver` on the picker's root measures its width, each sheet at least
    `SHEET_WIDTH_EM` (17.5em, `styles.ts`) wide; a change renders again with the new number (one row, never
    wrapped). Each sheet is at least that wide (`min-width`), so a picker without a width of its own (in a popover)
    is as wide as its sheets and keeps them. The view only knows the number shown (its `sheetCount`), so the arrows, the keyboard and the live region
    follow it. Without a measurement (the server, `renderToString`; no `ResizeObserver`) the most; the first
    measurement in the browser reduces them.
  - No gap between them, but a thin line (`borderColor`), none before the first sheet (the line lies outside
    and is clipped, CSS only); across an accentuated header a darker accent
    (`headerAccentuatedActiveBackgroundColor`).
  - Each sheet has its own title (a button up a view, from its own sheet) and grid (labelled by its title). The
    previous arrow is on the first sheet, the next arrow on the last (an empty place on the others); an arrow moves
    the view by one sheet, so a range's second month stays in view, and the last sheet decides whether there is a
    next one.
  - With more than one sheet, the days of the neighbouring months are empty between two sheets, where the
    neighbouring sheet shows them (no day twice), and shown at the outer edges (before the first sheet's month, after
    the last one's), as with one sheet; the 'minimal' size has none. `calendarSize` still sets the number of rows.
  - One tab stop for all sheets; the keyboard goes across them, and off the first or last one the view follows by as
    few sheets as needed. The live region names all sheets.
- `value`: a text, read and set.
  - Per unit: `2026-12-04`, `2026-W49`, `2026-12`, `2026-Q4`, `2026`; a time `14:30`; a date with its time
    `2026-12-04T14:30`. Several comma-separated: a multi mode all (sorted, each once), a range its two ends in order.
  - A complete one-day range has both ends (`A,A`); a range with only its start has one.
  - A time mode always has a value (`00:00` before a choice).
  - Setting it: what does not fit the mode is left out (a range keeps a valid start); the view shows the month (or
    year) of its first key.
  - A new selection mode reads the value's text again (as last set or changed): what does not fit is dropped.
- `onChange` only on a change by the user; never on setting the value or `update`.
- `resetView()`: back to the mode's first view, in the month of today.
- Locale and texts only from the adapter (`en-US` and English without one). Its `onChange` renders again. Month and
  weekday names, the first day of the week, the weekend and the 12- or 24-hour clock follow the locale.
- The texts (namespace `datePicker`): `texts/en.ts`, the MF2 messages in the package's `locales/date-picker/en.json` and `de.json`.
- ARIA and the keyboard (WAI-ARIA's date picker):
  - The header: three `<button>`s. The arrows labelled per view ("Previous month", "Next year", …); an arrow without a
    sheet there and the title of the top view `aria-disabled` (they keep their focus). The sheet's name in a live
    region (`aria-live="polite"`) that stays across renders, so a new sheet is announced.
  - The sheet: `role="grid"`, labelled by the title, `aria-multiselectable` in the multi and range modes; rows
    (`role="row"`, `display: contents`, so the CSS grid stays one); the weekdays `columnheader` with their full names,
    the week numbers `rowheader` of a column "Week"; the cells `gridcell` with their full names ("Sunday, March 15,
    2026"; the calendar's `label` of an item), `aria-selected` (chosen or inside the range), `aria-disabled`,
    `aria-current="date"` for today. An empty cell of the 'minimal' size is an empty `gridcell`.
  - One cell in the tab order, always an enabled one: the keyboard's, else the first selected, else the one of the
    sheet the user came from (the month in the year view), else today's, else the first enabled; a disabled one only
    when every item of the sheets is (the grid keeps a tab stop).
  - Keys on a cell: the arrows by one item (left and right flipped right to left), Home and End to the row's ends,
    Page Up and Page Down by a sheet (with Shift a year in the month view; the day kept within the month); across the
    sheet's edge the sheet follows, unless there is none (min. or max.). Enter and Space select (above the mode's view:
    go down).
  - The keyboard never goes to an empty cell (it goes to the sheet that shows the item) nor to a disabled item (past
    the min. or max., a disabled weekend): an arrow skips them in its direction (Friday to Monday), Home and End go to
    the row's first and last enabled item, a page that lands on one goes back towards the start (to the max. date, to
    the Friday). No enabled item that way: no move. Whether an item off the shown sheets is enabled, its sheet says
    (built for the question, not shown).
  - Every render keeps the focused element (its `data-focus`; a cell: the tab stop, which follows the focus).
  - Focusing a cell moves the tab stop in place, never by a render: a click focuses the cell on mouse down, and a
    render before mouse up would replace the cell, and the click would be lost (one click selected nothing).
- The time rows: a mode with a date and a time has them under the sheet (no view of its own): "Time" for one, "From"
  and "To" for a range (under the sheet side by side with a dash between, the labels only for assistive tech, so the
  two fit with AM/PM in the picker's width; each time with its date small below it, the label until the date is
  chosen, so it is clear which time belongs to which date); under the
  sheet the boxes are smaller and AM/PM horizontal; a time mode shows only its rows (no label for one time), with larger boxes. The rows can be
  used before a date is chosen: the time is kept and enters the value with the date.
- The time: two digit boxes, hour and minute (Material's digital input), and an AM/PM switch for a 12-hour
  locale, its two names the locale's own from `Intl` (the `dayPeriod` of 9:00 and 21:00: "AM", "a.m.", "오전"). A box accepts digits only (typed, pasted or dropped; anything else is not inserted) and takes them on `change` (Enter or leaving it; an out-of-range number is put back, a 12-hour hour
  keeps the half of the day) and the arrow keys Up and Down (both ends wrap; the minutes by `minuteStep`, to the next
  value on its grid, also from a minute off it), and the mouse wheel like them, only while the box has the focus (so
  scrolling the page never changes the time; one step per 50px, about a notch; a trackpad's small deltas add up). Every
  change of the time calls `onChange`.
- Renders are batched in a microtask; the one of `render` is synchronous.
- A building block, not a form field: no name, hidden input, `required` or validity. A field of the library that wraps
  the picker (an input with it in a popover) has them, in that library's way.
- No hydration: `render` renders the server's markup once more (the same markup, cheap at a few hundred nodes), so
  nothing visible changes.

## Todo (later)

- The week numbering: fixed ISO for now (see "Weeks" above). Open: the locale's own numbering where weeks start on
  Sunday or Saturday (week 1 the row with January 1, as in the US), by `Intl`'s first day of the week as
  vanillajs-datepicker guesses it (Sunday or Saturday: week 1 holds January 1; else ISO); `Intl` has no week numbers
  and no longer the minimal days of week 1. Against it: the same `2026-W12` would be a different week per locale.
