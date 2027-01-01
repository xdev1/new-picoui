# The list with its detail

- `ListDetailElement` (`<ui-list-detail>`): a list of entries and, beside it, what the app shows of the chosen one:
  messages, contacts, records. Rendered with `shared/vdom/` (JSX).
- One element, not a list and a split layout: the narrow form, the way back and the focus need both sides.
- `items` (`ListDetailItem`): `id`, `label`, `description?` (at most two lines), `detail?` (at the end of the label's line),
  `icon?`, `group?` (its heading; the entries without one first), `marked?` (something new: a bold label with a dot, read
  as `listDetailMarked`), `content?` (the app's own look in place of all of these, see "Icons and content"; assistive tech
  still reads them), `menu?`.
  - Without any: "No entries" (`listDetailNoItems`).
  - Entries that are all other ones than before (another page of a pagination, another folder) start at the list's
    top; with one of the entries before among them (a refresh, a search that narrows), the list stays where it is.
- `groups` (`ListDetailGroup`: `name`, `action?`): what the app says of a group, found by its name.
  - Its `action` (`ListDetailAction`: `icon`, `label`, `onSelect`): this package's subtle button with only the icon at
    the end of the group's heading (`internal-list-detail-button-<n>`), named by its `label`, also its tooltip
    (`internal-list-detail-tooltip-<n>`); e.g. to add an entry. A tab stop of its own: no key of the list leads to it.
  - A group named there shows also without entries, its heading alone: so its action is always there.
  - The order: the entries without a group, the groups of `groups` in the given order, then the others by their first
    entry.
- `selected` (reflected; `''`: none): the default slot (the app's content of the entry) shows while it is not `''`, else the
  slot `empty`. An id of no entry counts as chosen: a search that hides the entry does not close what the user reads.
  - Set by the app, the list scrolls to the entry (only the list, not the page).
- A choice fires the cancelable `select` (`ListDetailSelectDetail`: `id`), then sets `selected`. Not bubbling: the
  app's content may have such a list, too. The content's own `select` events (a text field's, a tree view's) do bubble
  through the element: a listener that may meet them compares `event.target`. React's and Vue's do.
- The two sides are the panes of this package's split panel (`internal-list-detail-split-panel-<n>`, see "The split
  panel"), in the element's shadow root: it sizes the list, shows one side in a narrow place, and has the line between
  them.
- `list-width` (`listWidth`, `20em`): a CSS length (`cssLength`), the split panel's `position`.
- `resizable` (a boolean attribute, reflected): the user drags the line between the sides, or moves it with the keys
  (the split panel's; else it is only a line). The list is at least `10em` wide and at most 70% of the element then.
  - When the user is done, the element sets `listWidth` (in the unit it had) and fires `resize` (a plain `Event`,
    not bubbling; the app reads `listWidth`). The line's name is the text `listDetailResize`. A double click on the line puts it back to the width the app set.
  - The element stores nothing: an app that remembers the width keeps it on `resize` and sets it.
- Both sides are as high as the element and scroll on their own, once the app gives it a height; else it is as high as its
  content. A line between them, no frame around.
  - Content that scrolls inside itself (a bar of its own that stays): the app's CSS gives it `flex: 1 1 0` and
    `min-height: 0`.
- Narrower than `45em` (its own width; the split panel's `singleBelow`): one side at a time, the list while nothing
  is chosen, else the content below a Back button (the part `back`, `listDetailBack`), which is a choice of `''`: `select` too, so the app
  may cancel it.
  - The focus goes along: to the Back button on a choice, back to the entry on the way back. Not when the app sets
    `selected`.
- The entries are buttons in lists (the chosen one `aria-current="true"`), not a listbox: an entry may have a menu button.
  One tab stop for all (the entry focused last, else the chosen one, else the first).
  - Up, Down, Home and End move and choose at once; in the narrow form they only move, as the content would take the
    list's place.
- A row's menu is the nav tree's: this package's context menu around it and a ⋯ at its end (no tab stop;
  `listDetailActionsFor`).
- `label`: the name of the list's side for assistive tech.
- The look from the package's theme, no keys of its own: the chosen entry on a tint of the accent. Parts: `list`,
  `divider` (the line between the sides, the split panel's), `entry`, `detail`, `back`. Its buttons and menus: `internal-list-detail-button-<n>`, `-menu-button-`, `-context-menu-`.
- Not in it: several chosen entries, entries loaded while scrolling, a search of its own
  (the slot `top`), until a page needs them.
- React: `ListDetail` (`items`, `label`, `listWidth`, `resizable`, `onResize(listWidth)`; `selected` controlled
  only when given; `topContent`, `emptyContent` in a `<span slot>` each; `children` the content; `onSelect(id)`, `ref`); on the server only its children. Vue: `ListDetail`,
  `v-model:selected`, `v-model:list-width`, its slots `top` and `empty`.
- Tests: `src/test/components/list-detail/` (`list-detail.test.ts`; `list-detail.browser.test.ts`: the narrow form, the
  scrolling, the focus), `src/test/react/list-detail.test.tsx`, `src/test/vue/elements.test.ts`. Explorer: the page
  "List with detail" in "Data" (`src/explorer/components/list-detail/list-detail.md`, see "Pages written in Markdown"; its
  `data.ts`).
