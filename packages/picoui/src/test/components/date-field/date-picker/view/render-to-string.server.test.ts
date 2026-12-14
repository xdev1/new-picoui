import { describe, expect, it } from 'vitest';

import { GregorianCalendar } from '../../../../../main/components/date-field/date-picker/core/gregorian-calendar.js';
import { EN } from '../../../../../main/components/date-field/date-picker/texts/en.js';
import type { DatePickerViewProps } from '../../../../../main/components/date-field/date-picker/view/date-picker-view.js';
import { DatePickerView } from '../../../../../main/components/date-field/date-picker/view/date-picker-view.js';

// Without a DOM: server-side rendering.
describe('DatePickerView.renderToString', () => {
  it('renders the whole picker', () => {
    const props: DatePickerViewProps = {
      selectionMode: 'dateTime',
      accentuateHeader: false,
      showWeekNumbers: false,
      sheetCount: 1,
      calendarSize: 'minimal',
      highlightCurrent: false,
      highlightWeekends: false,
      disableWeekends: false,
      enableCenturyView: false,
      minuteStep: 1,
      minDate: null,
      maxDate: null,
    };

    const view = new DatePickerView({
      calendar: new GregorianCalendar(() => 'en-US'),
      getLocale: () => 'en-US',
      getText: (key) => EN[key](),
      getProps: () => props,
      requestUpdate: () => {},
      onChange: () => {},
    });

    view.setValue('2026-03-15T14:30');

    const html = view.renderToString();

    expect(html).toContain('March 2026');
    expect(html).toContain('cal-cell--selected');
    expect(html).toContain('value="02"');
    expect(html).toContain('value="30"');
  });
});
