export { earliest, isAfter, isBefore, isoText, isSameDay, latest };

// Days are compared as days, whatever their calendars (Temporal's own `equals` also compares the calendars).

function isSameDay(one: Temporal.PlainDate, other: Temporal.PlainDate): boolean {
  return Temporal.PlainDate.compare(one, other) === 0;
}

function isBefore(one: Temporal.PlainDate, other: Temporal.PlainDate): boolean {
  return Temporal.PlainDate.compare(one, other) < 0;
}

function isAfter(one: Temporal.PlainDate, other: Temporal.PlainDate): boolean {
  return Temporal.PlainDate.compare(one, other) > 0;
}

function earliest(one: Temporal.PlainDate, other: Temporal.PlainDate): Temporal.PlainDate {
  return isAfter(one, other) ? other : one;
}

function latest(one: Temporal.PlainDate, other: Temporal.PlainDate): Temporal.PlainDate {
  return isBefore(one, other) ? other : one;
}

// A day as ISO 8601 text, whatever its calendar: `2026-12-04`.
function isoText(date: Temporal.PlainDate): string {
  return date.toString({ calendarName: 'never' });
}
