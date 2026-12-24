# The checkbox and the groups

- `CheckboxElement`: like an `<input type="checkbox">`: `checked` (the property; the attribute `checked` is
  `defaultChecked`, which a form's reset restores and which changes `checked` until the user or the property did),
  `value` (`on` by default: what a checked box submits under `name`; nothing when not checked), `required` (it must
  be checked: `valueMissingCheckbox`). Its label beside the box (normal weight, the required mark after it), the
  description below the label, the message below, indented to the label. The parts `label`, `input`, `description`,
  `error`, and `text` (the label's text: a host that shows only the box hides it).
- The box shows the property `checked` also after a click that a host canceled (a table whose selection decides
  the tick): the browser puts a canceled click's input back, so the controller sets it again once the click is over.
- `indeterminate` (a property of the checkbox, no attribute, like the input's): the box shows a dash, `checked` stays
  what it is; the user's next change ends it.
- `CheckboxGroupElement` (`values`, in the options' order; `required`: at least one) and `RadioGroupElement`
  (`value`, `''` for none; `required`: one): the options only as the property `options` (`FieldOption`: `description`
  a second line, `disabled`), like the choice fields; no child elements (so no radio button element). A label above
  (the group's name, `role="group"` or `radiogroup`, the part `options`), the description, the options in a column
  (each the part `option`), the message (`valueMissingOption`). `selectedOptions`: the options of the values.
  The same options set again (equal values and texts) change nothing: the inputs and the focus stay, so a host may
  set them on every render.
- `orientation` (`OptionsOrientation`): `vertical` (the default) a column, `horizontal` a row that wraps (the labels'
  own widths, no grid); an invalid attribute is `vertical`, an invalid property throws. No columns.
- `appearance` of the radio group (`RadioGroupAppearance`, the attribute reflected): `radios` (the default) or
  `segmented`: the options as the segments of one control in the controls' frame, side by side (whatever the
  `orientation`), the chosen one in the accent, the options' descriptions not shown; only as wide as its segments,
  also in a form layout. The radios stay, out of sight
  (the browser's group and keys; the focus ring on the segment). An invalid attribute is `radios`, an invalid
  property throws. On the part `options` as `data-appearance` (`default` in the checkbox group, which has none).
- The radios are native inputs with one name in the group's shadow root: the browser's radio group (one tab stop, the
  arrow keys choose).
- The boxes are the design language's `.ui-checkbox` and `.ui-radio` (drawn by us); an invalid one has the danger
  border.
- Like the other fields: the user-invalid rule (the message after the focus left the field or the group, or on a
  submit), the custom validity, form-associated (a group: one entry per value under `name`; a reset back to the values
  the app set last), a disabled fieldset, `input` and `change` on the user's changes.
