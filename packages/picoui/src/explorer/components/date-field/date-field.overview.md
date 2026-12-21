# Date field

A field for dates and times: a button that shows the value in the user's language, and a calendar in a popup. One
field for every kind of value: a date, a time, a week, a month, a quarter, a year, one, several or a range.

## Live demo

```html live
<div class="app-form">
  <ui-date-field label="Start" value="2026-12-04"></ui-date-field>
  <ui-date-field label="Vacation" selection-mode="dateRange" value="2026-12-21,2027-01-03"></ui-date-field>
  <ui-date-field label="Alarm" selection-mode="time" value="06:45"></ui-date-field>
</div>
```

## When to use

- A date, a time or a period in a form: a due date, a booking's range, a report's quarter.
- The value is sent with the form and has a validity: `required`, a first and a last day.

When not:

- A calendar that is always shown, as the page's main choice: the [date picker](#date-picker).
- A date the user knows by heart and would rather type (a birthday): a text field, see [Inputs](#inputs).

## Features

- **Every mode in one field**: `selectionMode` says what is picked. See [Date](#date-field/date),
  [Time](#date-field/time), [Ranges and several dates](#date-field/ranges-and-several-dates) and
  [Weeks, months, quarters, years](#date-field/weeks-months-quarters-years).
- **Limits and validation**: `minDate`, `maxDate`, `required`. See
  [Limits and validation](#date-field/limits-and-validation).
- **Several sheets**: up to three months side by side in the popup, for a range across them.
- **Calendar systems**: Gregorian by default, or another one the browser knows. See
  [Another calendar](#date-field/another-calendar).
- **The user's language**: the button shows "Dec 4, 2026" or "4. Dez. 2026", the value stays `2026-12-04`. See
  [In another language](#date-field/in-another-language).

## Keyboard

| Key                | What it does                                      |
| ------------------ | ------------------------------------------------- |
| Enter, Arrow Down  | On the button: opens the calendar                 |
| Escape             | Closes the calendar, the focus back on the button |
| Arrow keys         | In the calendar: to the next cell                 |
| Page Up, Page Down | A sheet back and forward                          |
| Enter, Space       | Picks the cell                                    |

All keys of the calendar: the [date picker](#date-picker/overview/keyboard).

## Good to know

- The value is always a text, the same in every language: `2026-12-04`, `2026-W49`, `2026-12-01,2026-12-14`, `14:30`.
- A single value closes the popup on the pick, a range with its end; several values and times keep it open.
- The user picks and does not type: the field's button is no text input.
- A field that is not `required` has a clear button once it has a value.
