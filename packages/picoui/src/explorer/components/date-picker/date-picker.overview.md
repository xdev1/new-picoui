# Date picker

A calendar that is always shown, in the page: the user picks a date, a week, a month, a quarter, a year or a time, one,
several or a range of them. It is the calendar the date field opens, on its own.

## Playground

Every property of the picker is a control here; the value below the calendar is what the app reads.

<!-- playground -->

## When to use

- A date is the page's main choice, and there is room to show the calendar all the time: a booking, a report's period,
  a planning view.
- The user compares days before choosing: a range across two or three months, side by side.
- The choice filters what is beside it: a list of the day's appointments, a chart of the chosen quarter.

When not:

- In a form: the [date field](#date-field) has the same calendar in a popover, with a label, a validity and a form
  value. The date picker has none of them.
- A date the user knows by heart (a birthday): typing is faster than a calendar.

## Features

- **Nineteen selection modes**: dates, weeks, months, quarters and years, each as one, several or a range; and times,
  alone or with a date. See [Selection modes](#date-picker/selection-modes).
- **Several sheets**: up to three months side by side, as many as fit the picker's width. See
  [Several sheets](#date-picker/several-sheets).
- **Limits**: a first and a last day, and weekends that cannot be picked. See [Limits](#date-picker/limits).
- **Display**: week numbers, marked weekends, today's mark, an accentuated header, more or fewer days around the
  month. See [Display](#date-picker/display).
- **Languages**: the names of the months and days and the first day of the week follow the app root's locale, also
  from right to left. See [In another language](#date-picker/in-another-language).
- **Calendar systems**: Gregorian by default; Persian, Hebrew, Islamic, Buddhist and the others the browser knows.
  See [Another calendar](#date-picker/another-calendar).
- **Theme**: the app root's, like every element's. See [Theme](#date-picker/theme).

## Value

The value is always a text, the same in every language, so it can be stored and compared as it is.

| Mode                 | Value                   |
| -------------------- | ----------------------- |
| `date`               | `2026-12-04`            |
| `week`               | `2026-W49`              |
| `month`              | `2026-12`               |
| `quarter`            | `2026-Q4`               |
| `year`               | `2026`                  |
| `time`               | `14:30`                 |
| `dates`, `dateRange` | `2026-12-01,2026-12-14` |

- Nothing picked: an empty text.
- Several values and a range's two ends are separated by commas, in order.
- What does not fit the mode is left out, also in a value the app sets.
- `change` fires for the user's changes only, never for a value the app sets.

## Keyboard

The cells are one tab stop; among them the keys move the focus.

| Key                          | What it does                              |
| ---------------------------- | ----------------------------------------- |
| Arrow keys                   | To the next cell in that direction        |
| Home, End                    | To the first and the last cell of the row |
| Page Up, Page Down           | A sheet back and forward                  |
| Shift + Page Up or Page Down | A year back and forward                   |
| Enter, Space                 | Picks the cell, or clears a picked one    |
| Arrow Up, Arrow Down         | In a time's box: a step up and down       |

- An arrow skips cells that cannot be picked, and stops at the first and the last day.
- The sheets follow the focus.

## Good to know

- It is not a form field: no `name`, no `required`, no validity. In a form, use the date field.
- A week is a row of the sheet and starts on the locale's first day; its number and its value are the ISO week's.
- In another calendar system a day and a week keep their text (`2026-12-04`); a month, a quarter and a year are that
  calendar's own (`1405-09`), so such a value is read with its calendar.
- Without an app root: English texts and the default theme.
