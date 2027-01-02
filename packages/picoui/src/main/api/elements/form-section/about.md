# The form section

- `FormSectionElement` (`<ui-form-section>`): a section of a form: a header (the part `header`, a line below it) of
  its heading (`heading`, reflected; the part `heading`: muted, a bit smaller
  than the fields' labels, as the line sets the section apart) and its actions at the end (the slot
  `actions`, e.g. a small subtle button), above its fields (the default slot). No header without a heading and
  actions.
- The header has `0.5em` above it, on top of the layout's gap: `1.5em` between a section and what is before it.
- No box (`display: contents`): its header and fields are items of the form layout's grid, the header across both
  columns, the fields lined up with the layout's others (the layout passes through it); outside a layout, items of the
  form's flow.
- With the labels aside it repeats the layout's rules for its own children (`::slotted` reaches only an element's own):
  what is no field spans both columns, a `<fieldset>` has no box. It gets the placement like a field (its custom state
  `labels-aside`).
- A group for assistive tech (`role="group"`), named by its heading (`ariaLabel` of its internals).
- No `disabled`: a fieldset's `disabled` reaches only controls in its own tree, not those in a slot of a fieldset in
  a shadow root, so only a native `<fieldset disabled>` around the section disables every control in it (also plain
  inputs and other libraries' controls); the layout passes through that fieldset too.
- React: `FormSection` (`heading`, `actions`: a `ReactNode` in a `<span slot="actions">`, `children`, `ref`); on
  the server only its children.
