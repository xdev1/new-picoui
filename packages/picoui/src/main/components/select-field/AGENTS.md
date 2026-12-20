# The choice fields

- Three kinds, by where the options come from: `SelectFieldElement` (a fixed list, `options`; the input read-only,
  typing jumps to an option), `ComboFieldElement` (a fixed list, narrowed by typing: the label contains the text),
  `AutocompleteFieldElement` (loaded while typing: `load(query, signal)`, `null` for none; `minQueryLength`, `1` by
  default, `0` loads on opening, negative throws). The keys, the list, its placing and its texts are the combo's
  (`createCombo`, `comboPopup` in the package's theme; see "The combo").
- An option: `FieldOption` (`value`, `label`, `description` as a second line, `disabled`).
- The options of the select and the combo field: the property `options`, or as markup, the field's option elements
  (`FieldOptionElement`, suggested tag `<ui-option>`; its direct children): the text is the label, `value` the value
  (without the attribute: the label), `description`, `disabled`. Never shown themselves (`hidden`).
  - The field knows no tag: an option element is a child with the internal `[readOption]`, and tells its parent
    field when it comes, goes or changes (`[syncOptions]`; `shared/option-channel.ts`, no entry exports the
    symbols), so one defined after its field counts too.
  - The property `options`, once set, replaces the option elements for good.
  - Only text: no content of the app's in an option.
  - React and Vue: `Option` (`value`, `description`, `disabled`, its content the label), the option element as a
    component, a `SelectField`'s or a `ComboField`'s children in place of `options`; the app chooses. So their
    `options` is set only when given (once given, it replaces the children for good, like the property). An option
    set again with the same value, label, description and `disabled` is no new one.
- `value` is an attribute too (the choice fields'): the start value of a field written as markup; it sets the value
  like the property, which is not written back to it.
- One value, or several with `multiple` (chips, each with a remove button; Backspace removes the last).
  - `maxChips` (`max-chips`): how many values show as chips, the rest as one chip `+N` (no remove button; read as
    "N more", `chipsMore`, the part `chip chip-more`); `0`: the values as text, separated by commas, on one line, cut
    off with an ellipsis (the part `values`). `Infinity` (the default, no attribute): every value a chip.
  - The chips and the input are in a box of their own (`.values`) that wraps onto more lines; the clear button and the
    chevron stay at the end of the frame, beside it. As text (`maxChips` 0) the box does not wrap: the text gives way. A negative
    number throws a `RangeError`, a missing or invalid attribute is the default.
    `value: string` (the first, `''` for none; setting it sets `values`) and `values: readonly string[]`.
    `selectedOptions`: the options of the values (a value without a known option has itself as its label); settable in
    the autocomplete only, where options come and go (a value set by the app needs its label). The labels of picks are
    remembered.
- Setting `value`, `values` or `selectedOptions` is no change by the user; a form's reset goes back to the values the
  app set last.
- A field that is not `required` has a clear button (×) once it has a value; a required one cannot be emptied. The
  select and combo fields have a chevron (opens and closes the list). Both buttons are out of the Tab order and keep
  the focus in the input.
- Like the text field: the label, the description, the message after the user-invalid rule, the custom validity,
  `valueMissing` for a required field without a value, form-associated (one entry per value under `name`; a single
  field's empty value `''`), a disabled fieldset.
- Events: `input` and `change` on every pick and removal by the user; the typed text's own events stay inside.
- The select field's `variant` (`SelectFieldVariant`, the attribute reflected; not the combo or the autocomplete
  field): `default` a form field, `subtle` a quiet control outside a form (a page size, a view's setting): no frame, a
  background only under the pointer, the buttons' radius, and as wide as its value. An invalid attribute is `default`,
  an invalid property throws.
  - Its width by CSS: the input's `field-sizing: content` (its value's label, else the placeholder).
  - The chevron is a part (`chevron`) of the select and the combo field: a host hides it for a mark of its own in its
    place.
