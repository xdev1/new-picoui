# The old date picker core

Kept here, not a part of picoui, not built or tested: a date picker core (`createDatePicker()`) with the API of
picoui's (`packages/picoui/src/main/components/shared/date-picker/`), on a Gregorian calendar of its own.

- The folders are those of `packages/picoui`, so the relative imports fit there.
- Only its own part of shared files is here: `locales/` has its messages only (the keys `datePicker…`).
- Its spec: `src/main/components/shared/date-picker/AGENTS.md`, written for its place in the package.
- Its tests: `src/test/components/shared/date-picker/`.
- Not here: what picoui builds on a date picker core (the date field, `<ui-date-picker>`, `shared/picker-theme.ts`,
  `shared/date-picker-props.ts`) and its demo.
