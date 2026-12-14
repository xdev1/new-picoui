import { describe, expect, it } from 'vitest';

import { CalendarLocale } from '../../../../../main/components/date-field/date-picker/core/calendar-locale.js';

const weekOf = (locale: string) => {
  const calendarLocale = new CalendarLocale(() => locale);

  return { firstDay: calendarLocale.getFirstDayOfWeek(), weekend: calendarLocale.getWeekendDays() };
};

describe('the week data, from Intl', () => {
  it('per region, the days numbered like Date (0 = Sunday)', () => {
    expect(weekOf('en-US')).toEqual({ firstDay: 0, weekend: [6, 0] });
    expect(weekOf('de-DE')).toEqual({ firstDay: 1, weekend: [6, 0] });
    expect(weekOf('ar-EG')).toEqual({ firstDay: 6, weekend: [5, 6] });
  });

  it('a locale without a region takes its likely one', () => {
    expect(weekOf('de').firstDay).toBe(1);
  });

  it('follows the locale\'s own first day (-u-fw-)', () => {
    expect(weekOf('en-US-u-fw-mon').firstDay).toBe(1);
  });

  it('the weekday names start on the first day', () => {
    expect(new CalendarLocale(() => 'de-DE').getWeekdayNames('short')[0]).toBe('Mo');
    expect(new CalendarLocale(() => 'en-US').getWeekdayNames('short')[0]).toBe('Sun');
  });
});
