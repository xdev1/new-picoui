# The pagination

- `PaginationElement` (`<ui-pagination>`): the pages of a list too long for one: previous, the page numbers, next.
  The app gives the numbers and shows the page's items itself; the element loads nothing. Rendered with
  `shared/vdom/` (JSX). The data table's footer and its toolbar's pager are this element (see "The data table").
- `page` (from 1 on), `pageSize` (`page-size`, `25`), `total` (the items of all pages, `0`): attributes, reflected,
  whole numbers; an invalid attribute is the default, an invalid property throws a `RangeError`. `pageCount` (read
  only): at least one. A page past the last one (the items became fewer) shows as the last.
- One element, the range and the page size off until asked for, so a plain one is only the page buttons:
  - `showRange` (`show-range`): the range of the items shown at the start, "26-50 of 137" (one item: "41 of 41";
    none without items).
  - `pageSizeOptions` (a property, `[]`: none): a menu of the page sizes at the end, after a short line: this
    package's subtle menu button, "25 per page", the sizes under the heading "Page size", the current one checked;
    it opens above the button.
- The user's choice (a page, an arrow, a page size) fires the cancelable `change` (`PaginationChangeDetail`:
  `page`, `pageSize`; not bubbling: a host's own `change` listeners do not meet it). Not canceled, the element
  sets both itself, so markup alone works. The current page again and the current size again fire nothing.
  - Another page size keeps the first item shown: the page of the new size that has it.
- An app that loads a page before it shows it cancels `change` and sets `page` once the items are there.
  `loading` (reflected) marks what the user chose last meanwhile: a thin ring turns around that page, or in the
  place of the page sizes' chevron (still with reduced motion). The element remembers the choice only until it is
  shown or `loading` ends.
- The numbers: seven slots at most, the first and the last page, the current one with its neighbors, gaps ("…")
  between them (`pagination/slots.ts`, no DOM). Every slot is as wide as the largest page number needs (set
  inline), so the pages keep their width while paging. The current page is filled in the accent.
- `appearance` (`PaginationAppearance`, reflected; an invalid attribute is the default, an invalid property throws):
  - `numbers` (the default). Narrower than `28em` (its own width, a container query) it shows "3 of 14" in the
    numbers' place, so it never wraps. For that it takes its width from its container: a block.
  - `compact`: always "3 of 14".
  - `minimal`: only previous and next, inline and as wide as they are (a toolbar). With `showRange` the range is
    before them; with several page sizes too, the range is the button of their menu, which opens below.
- Previous and next: this package's subtle button with only a chevron (mirrored right-to-left), round like the
  page numbers, each with its name as a tooltip; disabled at the ends. The pages are native buttons, each named
  "Page 4", the current one `aria-current="page"`. A `<nav>` named by `label`, else by the text
  `paginationLabel`.
- The look from the package's theme, no keys of its own: muted texts in `fontSize`, the page numbers in
  `textColor`, under the pointer a translucent tint of it (the subtle button's). Parts: `pagination`, `range`,
  `pager`, `page`, `page-size`. Its controls: `internal-pagination-button-<n>`, `-menu-button-`, `-tooltip-`.
- Texts: `paginationLabel`, `paginationPrevious`, `paginationNext`, `paginationGoToPage` (`{ page }`),
  `paginationPageOf` (`{ page, pages }`), `paginationItemRange` (`{ from, to, total }`), `paginationItem`
  (`{ item, total }`), `paginationPerPage` (`{ count }`), `paginationPageSize`.
- Not in it: a field to go to a page, paging without a known total, items loaded while scrolling.
- React: `Pagination` (`total`, `pageSizeOptions`, `showRange`, `appearance`, `loading`, `label`;
  `onChange(page, pageSize)`; `ref`); on the server nothing. Vue: `Pagination`, `v-model:page`,
  `v-model:page-size`.
  - `page` and `pageSize` are controlled only when given. A given one is the app's, like the value of React's
    `<input>`: the element's own change is canceled, and it shows what the app gives next; so an app that loads
    first changes its state later, with `loading` meanwhile. One that is not given, the element takes itself.
- Tests: `src/test/components/pagination/` (`slots.test.ts`, `pagination.test.ts`;
  `pagination.browser.test.ts`: the narrow form, the widths), `src/test/react/pagination.test.tsx`,
  `src/test/vue/elements.test.ts`, and the data table's. Explorer: the page "Pagination" in "Navigation"
  (`src/explorer/components/pagination/pagination.md`, see "Pages written in Markdown").
