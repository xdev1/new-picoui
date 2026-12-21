# The date picker

- The date picker core: `createDatePicker` in `src/main/components/shared/date-picker/` (its tests
  `src/test/components/shared/date-picker/`, its texts in `locales/` with the others, namespace `ui`, keys prefixed `datePicker`), internal: no
  entry exports it. Its types `DatePickerSelectionMode` and `DatePickerCalendarSize` have a copy in the date picker
  element's declaration (the API imports nothing outside itself; a test checks that they match), which the main entry,
  `/react` and `/vue` export. Its own theme (`DatePickerTheme`) and i18n type; nothing of the provider, the theme or the texts of the rest of
  picoui. Its API is fixed (see its spec): `src/main/components/shared/date-picker/about.md`.
- A copy of its folder is all it takes to use it elsewhere: it imports nothing outside itself, and the rest of the
  package uses only its `index.ts`; a test checks both (`boundary.server.test.ts`).
- Its users: the date field and the date picker element. What they share: `shared/date-picker-props.ts`
  (`datePickerProps`: `selectionMode`, `minDate`, `maxDate`, `maxSheetCount`, `calendar`; `plainDate`, `sheetsWidth`) and
  `shared/picker-theme.ts` (`pickerThemeOf`: the picker's theme from the package's, also the accentuated header).
- `DatePickerElement` (`<ui-date-picker>`, registered by `picoui/all` and `picoui/date-picker`): the calendar of the
  date field, always shown. Not form-associated: in a form, the date field.
  - Every property of the core as a prop: `value` (the picker's text; the attribute the start value, not reflected;
    what does not fit the mode is left out), the shared four, `calendarSize` (`minimal` by default), `accentuateHeader`,
    `showWeekNumbers`, `highlightCurrent`, `highlightWeekends`, `disableWeekends`, `enableCenturyView`, `minuteStep`
    (1 to 60). Invalid attributes are the default, invalid properties throw.
  - `calendar` (the date field's too; an attribute, reflected): the calendar system, an id of `Intl`'s (`gregory`
    by default, `persian`, `hebrew`, `islamic-umalqura`, …; an invalid attribute is the default, an invalid
    property throws). Another one is a new core with the value: a day and a week keep their text in every calendar
    (ISO 8601), a month, a quarter and a year are the calendar's own (`1405-09`), so the app changes such a value
    with the calendar.
  - `change` (bubbling) on each change by the user; a value set by the app fires none.
  - The core rendered once into its shadow root (the part `calendar`, as wide as `maxSheetCount` sheets, at most the
    element's), its theme and texts the provider's; a prop change is the core's `update()`, a new theme or adapter
    a new core with the value and the props.
  - React: `DatePicker` (its props as properties, `value` when given, `onChange(value)`, `ref`); on the server
    nothing. Vue: `DatePicker` with `v-model`.
  - Tests: `src/test/components/date-picker/date-picker.test.ts`, `src/test/react/date-picker.test.tsx`,
    `src/test/vue/elements.test.ts`. Explorer: the page "Date picker" (`src/explorer/components/date-picker/date-picker.md`, see "Pages
    written in Markdown"; its `data.ts` has the selection modes).
