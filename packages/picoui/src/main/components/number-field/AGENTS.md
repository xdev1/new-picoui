# The number field

- A text input, not `<input type="number">`: the number is read and shown in the adapter's locale (`1,234.5`, German
  `1.234,5`), never the browser's language. `inputmode="decimal"` while `min` is at least 0 (a phone's keypad has no
  minus), else `text`; `autocomplete="off"`; not the browser's spin buttons.
- Typing (`isNumberDraft`): only what may become a number gets in: the locale's digits or `0`-`9`, its decimal
  separator (once) and its group separator (before it, and its stand-ins), a minus (`-`, `−`) only at the start and
  only where `min` is below 0 (or the text has one: a value set so); never `+`. Checked before an insertion
  (`beforeinput`: typed, pasted, a correction), which is canceled as a whole (a paste of `12 €` gets nothing in); a
  drop and a composition when they are done (put back to the last text). Where the groups are is not checked (German
  `1.5` may still become `1.500`): that stays `badInput`.
- Reading (`parseNumber`): the locale's digits or `0`-`9`, its decimal separator, its group separator only between
  groups of three digits (German `1.5` is no number, not 15), a plain space for a space separator (French) and `'` for
  Swiss German's `’`, a leading `-`, `+` or `−`. Shown (`formatNumber`): grouped, with all fraction digits (no
  rounding).
- The selection's members of an input (`setSelectionRange()`, `select()`, `selectionStart`, `selectionEnd`,
  `selectionDirection`): of the shown text, put in first (also before a render).
- While the user types, the input keeps their text (a draft); on `change` (leaving the field, Enter) a text that is a
  number is shown in the locale's form; one that is not stays as typed. A change of the language shows the value in
  the new locale (not a draft).
- `value: number | null` (`null`: empty, or a text that is no number; a value that is not finite throws), the attribute
  `value` is `defaultValue` (a plain number, `1234.5`); the form gets the plain number (`String(value)`, `''` for none).
- `min` (`-Infinity`: none), `max` (`Infinity`: none), attributes as plain numbers; `step: number | null` (`null`,
  no attribute, by default; zero or negative throws, an invalid attribute is none): what the step buttons, ArrowUp and
  ArrowDown add or take away (rounded to the step's decimals; within `min` and `max`; from 0, or the minimum when it
  is above 0), never a rule for the value: no `stepMismatch` (a default step would make every decimal invalid, like
  the browser's `step` of 1). Without a step the arrows step by 1. A step fires `input` and `change`; at a limit,
  nothing.
- The step buttons, only with a step: `−` and `+` at the input's end (inside its frame, `.steps`), each off at its
  limit and both while the field is disabled or read-only; out of the Tab order, a press keeps the focus where it is;
  held, the step repeats (after 400 ms, then every 60 ms); a click without a pointer (a screen reader's) steps once.
  Labeled by `stepDown` and `stepUp` ("Decrease", "Increase"). Its own stylesheet (`number-field/styles.ts`: the text
  field's and the buttons).
- Validity, in this order: the custom one, `badInput` (a text that is no number), `valueMissing`, `rangeUnderflow`,
  `rangeOverflow` (their limits formatted by the translation, raw numbers as params). Otherwise like the text field
  (`readOnly`, `placeholder`, Enter submits, the user-invalid rule, the reset, a disabled fieldset).
