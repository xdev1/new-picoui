# The page header

- `PageHeaderElement` (`<ui-page-header>`): the header of a page: its title
  (`heading`, an `h2`, the part `heading`) with its badges after it (the slot `badges`, e.g. a status in a
  `<ui-badge>`), its subtitle below, muted (`subheading`, the part `subheading`), and its actions at the end of the line (the slot `actions`,
  e.g. buttons). Each part only when given. A block (the part `header`).
- `heading` and `subheading` are texts (attributes, reflected); what is more than a text is the app's, in the slots.
- In a narrow header the actions wrap below the title (a flex row that wraps: no script, no query). Not selectable,
  like the toolbars. The look from the package's theme, no keys of its own; no texts.
- A page of a record (the header, tabs, the record's fields, "Edit" and "Delete") is a composition of the app's,
  not an element here.
- React: `PageHeader` (`heading`, `subheading`, `badges` and `actions`: a `ReactNode` in a `<span slot>` each,
  `ref`); on the server nothing.
  - A slot that is a row of the element (`badges`, `actions`; the form section's `actions`; `end` of the top bar, the
    cockpit and the app frame) gets its content by `rowSlot` (`react/row-slot.ts`): the `<span slot>` has no box of its
    own (`display: contents`), so the content's parts are the row's items, with its gap, like the element's own
    children.
- Tests: `src/test/components/page-header/page-header.test.ts`, `src/test/react/page-header.test.tsx`. Explorer: the
  page "Page header" (`src/explorer/components/page-header/page-header.md`, see "Pages written in Markdown").
