import type { DatePickerProperties } from '../../../../main/components/shared/date-picker/api/date-picker.js';
import { TemporalCalendar } from '../../../../main/components/shared/date-picker/calendar/temporal-calendar.js';

export { day, defaults, english, german, isoTexts };

const english = new TemporalCalendar('gregory', () => 'en-US');
const german = new TemporalCalendar('gregory', () => 'de-DE');

const defaults: DatePickerProperties = {
  selectionMode: 'date',
  maxSheetCount: 1,
  calendarSize: 'minimal',
  accentuateHeader: false,
  showWeekNumbers: false,
  highlightCurrent: false,
  highlightWeekends: false,
  disableWeekends: false,
  enableCenturyView: false,
  minuteStep: 1,
  minDate: null,
  maxDate: null,
};

// A day by its ISO 8601 text, in a calendar.
function day(text: string, calendar = 'gregory'): Temporal.PlainDate {
  return Temporal.PlainDate.from(text).withCalendar(calendar);
}

function isoTexts(dates: readonly (Temporal.PlainDate | null)[]): (string | null)[] {
  return dates.map((date) => date?.toString({ calendarName: 'never' }) ?? null);
}
