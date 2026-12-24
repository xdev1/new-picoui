# The form actions

- `FormActionsElement` (`<ui-form-actions>`): the buttons of a form or of a part of it ("Save", "Change password"), the
  default slot, in a row that wraps, `0.5em` between them.
- In a form layout with the labels aside: in the fields' column, at its start, so below the fields. With the labels
  above, in a narrow layout and outside one: at the start of the form's flow.
  - A direct child of the layout, or of its sections (a form section, a `<fieldset>`), like a field. It knows its place
    from the layout, as a checkbox does (the custom state `aside-control`; see "The form layout").
- Only the place of the buttons: which one submits is the button's `type`. A dialog's buttons belong in its footer.
- No properties, parts, texts or theme keys of its own. No setting to align them to the end, until a page needs it.
- React: `FormActions` (`children`, `ref`); on the server only its children. Vue: `FormActions`.
- Tests: `src/test/components/form-actions/form-actions.browser.test.ts` (its place needs layout),
  `src/test/react/form-actions.test.tsx`, `src/test/vue/elements.test.ts`. Explorer: the page "Form layout", its view
  "Buttons".
