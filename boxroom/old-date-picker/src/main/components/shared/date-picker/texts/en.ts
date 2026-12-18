export { EN };

// The English (en-US) texts as functions of their values and the locale: the library's default when the adapter has no
// translation, and the master of the MessageFormat 2 messages in `locales/` (`src/test/texts/texts.test.ts` checks that
// they match). The names of months and weekdays come from `Intl`, not from here.

const EN = {
  // The labels of the time rows: a range's two, a date's time.
  timeFrom: () => 'From',
  timeTo: () => 'To',
  time: () => 'Time',
  timeHour: () => 'Hour',
  timeMinute: () => 'Minute',
  // The name of the AM/PM column, for assistive tech.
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
};
