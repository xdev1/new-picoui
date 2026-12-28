# The form layout

- `FormLayoutElement` (`<ui-form-layout>`): a grid of its direct children, one below the other. `labels`
  (`FormLayoutLabels`, reflected): `above` (the default) the labels above their fields; `aside` beside them, in a
  column of their own as wide as the longest label (each field a subgrid of the layout's two columns: no fixed label
  width), aligned to its end, next to the fields; `aside-start` aligned to its start. One property, so no setting does
  nothing (an alignment with the labels above). An invalid attribute is `above`, an invalid property throws.
- Narrower than 17.5em (of its own, a `ResizeObserver`), the labels go above their fields. While it is not shown (a closed
  tab's) it stays as it was.
- Aside, a field's label is on the control's baseline (in the label column, also when empty), its description and
  message below the control; a checkbox or switch keeps its label after its box, in the fields' column; a group's
  label goes in the label column; the form actions go in the
  fields' column too; any other child spans both columns, also in a form section (not in a `<fieldset>`, whose children no
  stylesheet of ours reaches: there the app's CSS places it).
- Only direct children are laid out, and the children of its sections (a `<fieldset>`, a form section), as deep as
  they nest. A `<fieldset>` that is a direct child has no box (`display: contents`: a grid's columns do not reach through a fieldset), its legend the
  app's to place (e.g. across both columns), and a `display` of the app's on it wins (a page's styles beat
  `::slotted`); a field in a `<div>` keeps its label above. The layout tells its
  children (an internal method), and a field connected later asks its parents (through its sections). The fields show it as custom states
  (`labels-aside`, `labels-start`, `aside-control`), which their stylesheets follow: no attribute on the field.
- A field's control takes the columns after the label's, so a page's CSS may give the layout more than two
  (`app-kit`'s rows).
- No several columns, `colspan`, rows or responsive steps until a form needs them.
- React: `FormLayout` (`labels`, `children`, `ref`); on the server only its children.
