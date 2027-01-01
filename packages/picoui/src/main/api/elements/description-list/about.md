# The description list

- `DescriptionListElement` (`<ui-description-list>`): labels with their values, e.g. a record's fields. Its entries
  are its item elements, `DescriptionListItemElement` (`<ui-description-list-item>`; its direct children): `label`
  (an attribute, reflected) and, as its content (the default slot), the value: a text, or anything else (a badge, a
  link).
- Only item elements, no `items` property: the values are content of the app's, not data of the list's.
- A grid of two columns (the part `base`): the labels' as wide as the longest label, each at its end, next to its value
  (like a form layout's labels aside), the values in the rest; an
  entry is a subgrid of both, its label and its value on one baseline. A value's long word wraps.
- Narrower than `17.5em` (the list's own width, a container query): one column, each label above its value, at the start.
- An item outside a list is a block of its label above its value.
- For assistive tech a list of items (`role="list"`, `role="listitem"` of their internals), an item read as its
  label, then its value. No `<dl>`: its `<dt>` and `<dd>` would be in other shadow trees than the list.
- The look from the package's theme, no keys of its own: the label in `mutedTextColor`, the value in `textColor`,
  both in the theme's `fontSize`; `0.5em` between the entries, `1.5em` between the columns. The item's parts:
  `label`, `value`. No texts.
- Not in it: several pairs of columns side by side, lines between the entries, a heading (the card has one), a mark
  for an empty value, the labels above their values as a setting, until a page needs them.
- React: `DescriptionList` and `DescriptionListItem` (`label`, `children`, `ref`); on the server only their
  children. Vue: the same two.
- Tests: `src/test/components/description-list/` (`description-list.test.ts`; `description-list.browser.test.ts`:
  the columns, the narrow list), `src/test/react/description-list.test.tsx`, `src/test/vue/elements.test.ts`.
  Explorer: the page "Description list" in "Data" (`src/explorer/components/description-list/description-list.md`, see "Pages
  written in Markdown").
