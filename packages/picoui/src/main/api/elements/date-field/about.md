# The date field

- One field for every mode of the date picker (`selectionMode`, the picker's: `date` by default, `dates`,
  `dateRange`, `dateTime`, `week`, `month`, `quarter`, `year`, `time`, …; an invalid attribute is `date`, an invalid
  property throws), not a field per mode.
- Its value is the picker's text (`2026-12-04`, `2026-W49`, `2026-12-01,2026-12-14`, `14:30`), also in the form; set
  by the app, what does not fit the mode is left out (the picker's rule). `minDate`, `maxDate`: a day as text
  (`min-date="2026-01-01"`), `''` for none; an invalid attribute is none, an invalid property throws.
- A button (`part="input"`, named by the label and the value) shows the value in the adapter's locale
  (`formatDateValue`: "Dec 4, 2026", "Dec 1 – 14, 2026" by `Intl`'s `formatRange`, "Week 49, 2026", "Quarter 4,
  2026", "Dec 4, 2026, 2:30 PM"), or the placeholder; an icon at its end of what opens: a clock for `time`, a clock with a dotted stretch for
  `timeRange`, a calendar for every other mode (Bootstrap Icons', filled).
- The picker (`createDatePicker`, rendered once into the popover, `highlightCurrent`, its texts from the adapter) in
  a `popover="auto"` (`role="dialog"`, the part `popup`): a click or ArrowDown on the button opens it; Escape or a
  click outside closes it (the browser's light dismiss), the focus back on the button. Placed below the button by
  anchor positioning (an anchor name per field, inline), above it when there is no room.
- A single mode closes it on the pick, a range with its end; several values and times keep it open.
- A range mode (`…Range`) has a footer below the picker (the part `footer`, as high as its button, the small text
  size): what is picked so far on the left (the range as on the button, or its start alone while the end is still to
  come, "Dec 4, 2026 – …"; announced politely), and while something is picked a Clear button on the right
  (`clearValue`): it empties the field like the user and closes the popover.
- A field that is not `required` has a clear button once it has a value. Otherwise like the choice fields: the
  user-invalid rule (the message once the popover closes after a change, or on a submit), `valueMissing`, the custom
  validity, a form's reset back to the value the app set last, a disabled fieldset, `input` and `change` on the user's
  changes.
- `calendar`: the picker's calendar system (see "The date picker"). The button shows the value in it
  (`formatDateValue`), always, also where the locale has another calendar of its own (`ar-SA`): the field shows what
  the picker shows.
- `maxSheetCount` (`max-sheet-count`): the picker's, the most sheets side by side, 1 to 3 (as many as fit), `1` by
  default; an invalid attribute is `1`, an invalid property throws. The popover is only as wide as its content, so
  the field gives the picker's container the sheets' width (`count × 17.5em`, the picker's least width of a sheet,
  in its text size; at most the window's, less `3.4em`): the picker then shows as many as fit.
- The picker's theme from the package's (`pickerThemeOf`); its cells' radius the buttons' radius, at most `5px` (the
  default): a theme's pill buttons would make round cells.
- No more of the picker's properties (week numbers, weekends) until a field needs them.
