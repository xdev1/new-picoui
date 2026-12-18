import { constant } from '../utils.js';

export type { PickerTextKey };
export { en };

// The English (en-US) texts: the picker's own when the adapter has no translation. The names of months and weekdays
// come from `Intl`, not from here.
const en = constant({
  // The labels of the time rows: a range's two, a date's time.
  timeFrom: () => 'From',
  timeTo: () => 'To',
  time: () => 'Time',
  timeHour: () => 'Hour',
  timeMinute: () => 'Minute',
  // The name of the AM/PM switch, for assistive tech.
  timeMeridiem: () => 'AM/PM',
  // The header's arrows, for assistive tech, per view.
  navPreviousMonth: () => 'Previous month',
  navNextMonth: () => 'Next month',
  navPreviousYear: () => 'Previous year',
  navNextYear: () => 'Next year',
  navPreviousDecade: () => 'Previous decade',
  navNextDecade: () => 'Next decade',
  navPreviousCentury: () => 'Previous century',
  navNextCentury: () => 'Next century',
  // The column of the week numbers, for assistive tech.
  weekNumberHeader: () => 'Week',
});

type PickerTextKey = keyof typeof en;
