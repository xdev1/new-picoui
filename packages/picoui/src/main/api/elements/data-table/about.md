# The data table

A data table without React: `DataTableElement` with a controller (`createDataTableController()`), and its React component (`DataTable`, see "React" below). Used by the upload
manager, its tests and the explorer so far.

- Use:
  ```ts
  const controller = createDataTableController<User>({ source, columns, filters, actions });

  table.controller = controller; // <ui-data-table searchable striped page-size="50">
  ```
- Two parts, by what they hold:
  - The controller's options: what the table is about (typed by the row): `source`, `rowKey`, `columns`, `labels`,
    `filters`, `actions`, `renderDetail`, `groupBy`, `renderGroup`, `reorder`, `saveRow`, `createRow`, `editFields`,
    `defaultSort`, `defaultFilters`, `title`, `subtitle`, `empty`. Fixed for a controller's life: another table is
    another controller.
  - The element's attributes and properties: how it looks, the same for any rows: `density`, `layout` (`auto`: cards
    below 576 px of its own width; `table`, `cards`), `footer`, `pager-position`, `striped`, `searchable`,
    `reloadable`, `show-total`, `selectable-groups`, `row-action-look`, `selection-appearance`, `page-size` (25; a
    `RangeError` for no positive integer), and the properties `pageSizeOptions`, `savedFilters`, `controller`.
- The controller (`TableController<Row>`): `reload()`, `getSelectedRows()`, `clearRowSelection()`, `editRow(row)`,
  `addRow(template)`, `onSelectionChange(listener)`. Only what `createDataTableController()` made is one (else a
  `TypeError`), and it serves one element (else an `Error`). The element's `controller` is an `AnyTableController`
  (what needs no row type), so a controller of any row type is set without a cast.
  - `update(options)`: other parts for the table (columns, actions, filters, the source, …; not `rowKey`,
    `defaultSort`, `defaultFilters`), an `undefined` one changes nothing. Nothing is reset or loaded again (the page,
    the sort, the selection, the hidden columns, the filters stay); only a filter that is no longer defined goes, with
    a load. A new `source` is asked from the next load on: `reload()` for its rows.
- `defaultPage` and `defaultSearch`, like `defaultSort` and `defaultFilters`, say where a table starts (an app's
  address). A page past the last one shows the last.
- The table lives while the element is connected and has a controller: it loads then, and again when put back; without
  a controller the element is empty.
- Before the first rows are there, their place says "Loading…" (the text `tableLoading`, in the empty state's box, so
  as high as it): shown with the loading bar, after its delay, so a fast load shows none; no icon, the bar is what
  moves. The action column has its place in the header already. A later load keeps the rows of the one before, dimmed.
- A failed load shows in place of the rows (never the rows of the load before: they are another query's): a fixed
  text and "Try again", which loads again. The error itself is the developer's: logged (`console.error`), not shown.
- Shadow DOM: the table's own parts are in its shadow root, with its stylesheet (one per theme, every rule nested in
  the table's root, `.data-table`; BEM, `data-table__…`, state as `data-*`). The page's CSS does not reach them; the
  host is a block.
- As high as its rows; with a `height` or a `max-height` of the app's on the host (the host is a flex column) only
  the rows scroll, the toolbar, the header row and the footer stay. The room of the rows' scrollbar is always there
  (`scrollbar-gutter: stable`), so the columns keep their widths when the rows start or stop to scroll.
- The app's nodes stay in the light DOM, so the app's CSS reaches them: each is in a carrier (a `<span slot>` child
  of the host, without a box: `display: contents`), assigned to a slot at its place in the shadow tree
  (`content-<id>`, an id per node). A text needs no slot: it is the place's own.
  - A render builds the view first, removes the carriers of nodes no longer placed, then changes the tree, then adds
    the new carriers in one step: a slot that goes while its carrier is still there makes the browser assign the
    slots again each time (a page of 500 rows with three rendered columns: twice the time). Measured by
    `slots.browser.test.ts` with 3 and 20 rendered columns: such a page changes as fast as one of texts.
  - A place with a label (an own filter's, an own editor's): the label comes along in the carrier, hidden, with the
    id the node refers to (`aria-labelledby`): ids do not reach into a shadow root.
  - The listeners are on the shadow root and read the event's path (`composedPath()`, `view/event-path.ts`): a click
    in the app's content is found in its cell and row.
- The theme and the adapter from the nearest `<ui-app-root>`, like every element here; the theme is the
  package's (`Theme`): the table has no tokens of its own. Its texts: the keys `table…` of the namespace
  `ui`.
- Its controls are this package's elements, registered under internal tags (`internal-data-table-button-<n>`, …;
  `controls.ts`): buttons, menu buttons (the actions' menus, the columns, the saved filters), the pagination, the
  context menu element around the rows, checkboxes (the selection), the fields (the search, the filters, the
  editors), the radio group (a boolean filter). No control of its own where one exists here. An icon-only button is
  named by `aria-label`; a field without a visible label has its `label`, hidden (`::part(label)`).
- Content of the app (`TableContent`: a string or a node): a column's `render`, `renderDetail`, `renderGroup`, an own
  filter or editor. A node is kept per row and stays in its carrier from render to render (cells and details until
  the next load; a filter's or editor's control while its value's revision stays), so it keeps its state and focus.
- The built-in filters (`textFilter()`, `selectFilter()`, `autocompleteFilter()`, `dateRangeFilter()`,
  `numberRangeFilter()`, `booleanFilter()`) and editors (`textColumnEditor()`, `selectColumnEditor()`,
  `dateColumnEditor()`) are opaque values the table renders with its fields; an app's own is a function that returns
  its control.
  - An autocomplete filter's `optionsOf(values)`: the options of values that were not chosen in its list (a saved
    filter's, a default one's), for their labels, on the pill and in the field. Asked once per value; "…" meanwhile. The
    label is not part of the filter's value, so a renamed record shows its new name. Without it, or without an answer,
    the value itself shows.
  - "Save as…" gives the name field the focus.
  - A text filter's match modes (`matchModes`: contains, starts with, ends with): this package's select field,
    `subtle`, in the text field's slot `start`, as high as the frame with a line after it. No native control in the
    table. The first focus of the filter is the text, not the select.
- Only the filter drawer (no filter view): the draft counts on Apply (Enter in a text input too); the applied filters
  as pills. A pill is gray (`hoverBackgroundColor`, under the pointer `activeBackgroundColor`), without a frame, its texts in the text color. Saved filters: the element's `savedFilters` (`items`, `save`, `remove`, `setShared`, `sharing`), the app's
  data; no store or hook here.
  - Part of the table, not a popup: at its end edge and as high as it, with only a line and a soft shadow on its
    start side. It covers the toolbar's bar and the pills too (the element measures how far it reaches up, after each
    render and on a resize), so its header is on the bar's line.
  - The filters as a grid: each label beside its control, in a column as wide as the widest label, with a dot while
    the filter is set in the draft. The drawer shows the labels; a built-in field's own label is hidden, an app's own
    control is named by the drawer's (`labelledBy`). Only the filters scroll.
  - Two columns of filters (the drawer wider) when one column would scroll: measured once when it opens, never
    switched while open; one column in a drawer narrower than 40em (a container query).
  - It opens uncovered from the end edge (a `clip-path`, with a fade) and closes the same way played back: closed, it
    stays for 250 ms (`data-closing`, inert, no longer `[data-filter-drawer]`), then is removed. None with reduced
    motion.
  - Escape closes it, also while the focus is elsewhere on the page (not a popup's Escape). A press outside closes
    only an unchanged one, and that click does nothing else (no row is selected by it).
  - While the filters are open, the toolbar and the rows are gray (a CSS `filter`, with a transition; none with
    reduced motion).
  - Where the filters open: `filterPlacement` (`filter-placement`, `TableFilterPlacement`; React's and Vue's prop too).
    - `auto` (the default): `drawer`, and `table` for a table that is itself in a modal dialog (also a drawer of
      the dialogs): no second layer over the first. The table looks for an open modal `<dialog>` around it,
      through slots and shadow roots, at each render.
    - `drawer`: the dialogs' drawer (`surface: 'drawer'`) at the window's end edge. `dialog`: a dialog in the
      middle of the window. `table`: the table's own drawer, all of the above.
    - `drawer` and `dialog` are a form dialog of this package's dialogs (`view/filter-dialog.tsx`,
      `FilterDialog`), in place of the table's own drawer.
    - The table has a dialogs controller of its own, made with its first dialog, mounted in the table's shadow
      root (`.data-table__dialogs`; a modal dialog is in the top layer wherever it is in the tree): the dialog has
      the table's provider, and its content is in the table's shadow tree.
    - The dialog has the title, the close button, Cancel and Apply. Enter in a text input applies (the dialog's
      default button). Closing drops the draft at once, also a changed one: no discard question (filters are
      quickly set again).
    - The dialog's icon is the filter button's, in the accent while filters are set.
    - Right after the dialog's title: the number of filters set, as a badge. In its header (its `headerActions`),
      as in the drawer's: Clear (while filters are set), Reset (while the draft differs from the applied filters);
      they keep the dialog open. The dialog gets the actions only while one of them shows.
    - Its content: the filters and the saved filters as in the drawer (`FilterRows`, `SavedFiltersFooter`), one
      column. In the dialogs' drawer the saved filters are at the bottom, above the buttons; in the centered
      dialog right below the filters. The table renders it, the title, the icon and the header's actions, each
      into an element with the table's stylesheet in a shadow root of its own; the draft is the drawer's state.
      The dialog's first focus is the clicked filter, else the first one.
    - An app's own filter control keeps its place of the table (its slot's name), built with the table's view
      (`FilterDialog.prepare()`), and the content passes that slot on (a `<slot>` of the table's tree among the
      content's children). So it shows in the dialog whoever renders it: the app's node in the table's carrier,
      React, Vue.
    - It goes with its table. The table's own keys and "press outside" are not used there.
    - Tested in the browser (`filter-drawer.browser.test.ts`, React's control in `react/data-table.browser.test.tsx`);
      the jsdom tests name `table` (jsdom has no modal dialogs). The explorer's "Filters" has all three.
- The pager is this package's pagination (`internal-data-table-pagination-<n>`, see "The pagination"), with the
  item range and the page sizes: in the footer with the page numbers, in the toolbar (`pager-position="toolbar"`)
  its `minimal` form, the range as the page sizes' button.
  - The table loads a page before it shows it: it cancels the pagination's `change`, loads, and gives it the page
    shown (the last finished load). What loads is marked by the pagination's `loading`: the clicked page with the
    loading bar, after its delay; a new page size at once.
  - A new page size starts at page 1.
- The actions by what they act on (`generalAction()`, `singleRowAction()`, `multiRowAction()`, `groupAction()`, menus
  as plain objects); the selection mode follows from them (a multi-row action: several rows; a single-row action in
  the toolbar: one; else none). Another page, sort, search or filter clears the selection.
  - The general actions are in the toolbar, so not while rows are selected: the selection bar, which takes its
    place, has only what acts on the selection, so nothing there is ambiguous ("Export": these rows or all?).
    `pinned` puts one at the toolbar's very start.
  - The selection bar's pill ("3 selected", a click clears the selection) is gray, not a tint of the accent
    (`activeBackgroundColor`, under the pointer a shade darker): the selected rows show the selection, the pill
    only counts them.
  - A menu with both kinds shows its general actions in the toolbar, and only its actions on the selection in the
    selection bar.
  - A separator among the actions (`{ type: 'separator' }`, a menu's too): a short line between two actions shown
    side by side in a part of the toolbar, and a line in a row's context menu between two actions of one kind. None
    at a start or an end, one for several, none among a row's own buttons.
  - Subtle buttons side by side in the toolbar (the table's own, the app's subtle actions) are one group: `1px`
    between them, in place of the bar's gap.
  - A link action (`variant: 'link'`) in the toolbar is the link button as it is, with `0.375em` more room on
    both sides: its focus ring lies outside its box, and with the bar's gap alone the rings of two link actions
    side by side would overlap.
- A double click runs the default action of the row that got its first click, also when the rows moved in between (the
  selection's bar may wrap onto a second line): the second click then does nothing where it lands.
- Editing: one form at a time, for an edited row (`editRow`) and a new one (`addRow`) alike, over the toolbar and the
  rows from right below the title and the subtitle (nothing moves): a box with a shadow, its headline ("New row",
  "Edit row") on top, Cancel and Add or OK at the end of that line. While the page scrolls it stays at the top, as long
  as the table is there; not one higher than 80% of the window. An unchanged row closes without `saveRow`; a failed
  save keeps the form with the error's message. The table is inert around it, gray as while the filters are open.
  - The fields check themselves, as in any form: a text or date editor with `required` shows its message below the
    field on OK, Add or Enter, nothing is saved, and the first invalid one takes the focus. An
    unchanged row closes without a check. An app's own editor is not checked.
  - The select editor always has one of its options: no clear button (its field is `required`, the mark hidden). A
    column that may be empty names that as an option: `{ value: '', label: 'None' }`.
- Rows are moved by their handle (pointer) or Alt+ArrowUp/ArrowDown (`reorder`), also into another group; no sorting
  then.
- Groups (`groupBy`) are runs of the page's rows, as the source gives them: the source sorts by the group first, then
  by the query's sort (only it can keep a group together across pages). Rows of a group that are not together show
  the group again; the table warns. `localPage()` and `localSource()` do it with their own `groupBy`
  (the table's): the group first, in the order of `groupOrder`, then of the groups' first rows; and they give the
  groups' totals, so a header counts its rows over all pages ("10 of 15") and a group of `groupOrder` without rows is
  shown empty (a row can be moved there).
- Rendering: `shared/vdom/` (no dependency), written as JSX with three pragmas per file
  (`/** @jsxRuntime classic */`, `/** @jsx h */`, `/** @jsxFrag Fragment */`), so a copy compiles the same in any
  project, whatever its JSX setting. Every `.tsx` file outside `react/` has them (the React wrappers use React's
  JSX); a test checks it.
  - Components are plain functions, called at once: no state in the view. A component's `key` is its element's, so
    a row keeps its elements when it moves (its focus, its fields). All state is in the model's classes; a
    change asks the element to render (one render per microtask).
  - A prop is set as a property where the element has one, else as an attribute; handlers are `on…` props in lower
    case (`onclick`). A function is only an `on…` prop or a property (a field's `load`). The props a development JSX
    transform adds (`__source`, `__self`) are dropped.
- Layout of `src/main/components/data-table/`:
  - `data-table-element.tsx` (the element: its settings, the model's life, the delegated listeners, the render),
    `controller.ts`, `filters.ts`, `editors.ts`, `actions.ts` (the public builders), `controls.ts`, `icons.ts` (the
    icons as CSS masks), `stylesheet.ts`, `index.ts` (what the main entry exports).
  - `core/`: logic without DOM and without state (the layout of the columns, the grid's tracks, the headers, the
    pager, the grouping, the actions' places, the filters' summaries, `localPage()` and `localSource()`).
  - `state/`: the state, a class per concern: `TableModel` (the query, the loads, the view's snapshot `view()`), with
    `RowSelection`, `RowEditState`, `RowMoves`, `ColumnState`, `FilterDrawerState`.
  - `view/`: the JSX, a file per part (`toolbar`, `table-header`, `table-lines`, `table-cards`, `edit-form`,
    `filter-drawer`, `filter-fields`, `footer`), all with one `ViewContext` (the snapshot, the model, the places);
    `parts.tsx` (what several parts use: `Tag`, `Icon`, `IconButton`, `ActionList`, `Content`); the pointer work as
    plain modules (`row-drag.ts`, `column-resize.ts`, `row-events.ts`, `tooltip.ts`, `event-path.ts`).
  - `styles/`: `base.ts`, `grid.ts`, `panels.ts`.
  - The API types: `src/main/api/elements/data-table/`, a file per topic.
- The columns share the table's width (a column's `width`: a number is its share, `1` by default), whatever their
  content: a text that does not fit is cut. The rows scroll sideways only where fixed widths (a resized column, a
  `width` that is a length) need more than the table has. "Optimize column widths" is the way to widths by content.
- The rows as cards (a narrow table, `layout="cards"`): a line per shown column, its header as the label.
  - A column whose cell is an empty text has no line in that card: no label without a value.
  - A text is shown whole there, wrapped: a card has the room below it.
  - A card's bar on top has the selection, the details' toggle and the row's actions at its end. A card with
    only actions has them as its last line, at its end: on top they would read as part of the card before.
  - A column may name its place in a card (`card`, `TableCardPlace`): with one, every card is an entry of a list,
    as a phone's lists are: `title` (bold), `text` (muted, at most two lines), `detail` (one small muted line of
    all of them, a dot between two), without the columns' labels; a column without a place keeps its labeled
    line, below them. The selection and the details' toggle are at the entry's start, the row's actions at its
    end: several behind one ⋯ (a menu button of them, named by the text `tableRowActions`), one as its own button.
    The table's layout is untouched: `card` says only what a card looks like.
    The checkbox of the selection shows in every entry all the time, as in a row: no mode that a long press starts.
- The column menu (the layout, the column widths, the hideable columns) is at the end of the toolbar's bar. Where
  it would be the bar's only content (no search, no reload, no filters, no general or pinned actions, no pager in
  the toolbar), there is no bar: the menu is at the end of the header row, in the action column's header, else in
  the last column's (`view/column-menu.tsx`, `isColumnMenuInHeader`). A smaller button there, which takes no height.
  - Not for cards (no header row), and not in a table with a selection: the selection bar takes the bar's place,
    so the bar keeps that room.
- In a toolbar narrower than `36em` (its own width, a container query) the search has the bar's whole first
  line; the filters and the actions follow below it.
- The table as a CSS grid (`role="table"`): the rows are subgrids, the header and the meta columns (handle, selection,
  details) sticky, the action column sticky at the end; the widths of resized columns inline.
- A header of one line is as high as a row, in every density: as a row of texts, or as a row with controls where the
  table has details or row actions (by what it is made of, not by the rows shown, so from the start). A header with
  column groups has its own height.
- The header row is as high with the toggle of all details as without it (before the first rows, a page without
  details), in every density: that toggle is a smaller button, which takes no height of its own.
- No frame around the rows: a line below the header, and one where the rows end (also where they scroll); none
  below the empty state and below cards.
- A line before the action column, in the data rows and through a row's details (an empty cell below the row's
  actions); not in the header or a group's header.
- The pointer is a hand (`cursor: pointer`) where a click selects the row: over its data cells and its selection
  cell, also a card's; not over a control cell, a row's details, or a table without a selection.
- The rows' grounds, from the theme: a stripe `highlightBackgroundColor` (the lightest gray), the row under the
  pointer and a selected row `activeBackgroundColor` (a shade darker, so the pointer shows on a stripe too). With
  `selection-appearance="accent"`: a selected row a tint of the accent (12%), under the pointer a stronger one (20%).
- The header has no band: the plain surface (`backgroundColor`, opaque for the scrolled rows), a line below it.
- Explorer: the page "Data table" (`src/explorer/components/data-table/data-table.md`, see "Pages written in Markdown"): a view per
  topic. Its `data.ts`: the rows, and the made-up server's functions (`localPage()` over them, with a delay).
- Tests: `src/test/components/data-table/` (`fixture.ts`: a table in the document with a made-up source, its helpers
  search the shadow root, `placed()` the app's content of a place; a file per topic; `core/` for the logic;
  `slots.browser.test.ts`: the cost of slots; `slot-channel.test.ts`: the slots of a host's own content). The React
  component's: `src/test/react/data-table.test.tsx`, `data-table.browser.test.tsx` (the cost of React content).
- React (`picoui/react`): `useDataTableController(options)` and `DataTable`.
  ```tsx
  const controller = useDataTableController<User>({ source, columns, filters, actions });

  return <DataTable controller={controller} searchable striped pageSize={50} />;
  ```
  - The hook takes the controller's options on every render and returns the controller, the same object for the
    component's life (`reload()`, `editRow()`, the selected rows; no `update()`: the options are the hook's). An
    option that is another value than on the render before goes to the element's controller (`update()`): parts made
    on every render are fine, parts kept (`useMemo`) save the table's work. `rowKey`, `defaultSort` and
    `defaultFilters` count only at the start; an option left out later stays as it was.
  - `useDataTableSelection(controller)`: the selected rows as state (`useSyncExternalStore` on the controller's
    `onSelectionChange()` and `getSelectedRows()`, whose list stays the same between changes): the component
    renders again with each change of the selection; none while the controller has no table. Vue has the same
    composable, a ref.
  - `DataTable`: the element's settings as props (`density`, `layout`, …, `pageSize`, `pageSizeOptions`,
    `savedFilters`), set as properties only when the prop changed (what the user chose meanwhile, the page size,
    stays); `controller`, set while mounted and freed after; `ref` the element. On the server nothing.
  - The app's content is anything React renders (`ReactNode`: a column's `render`, `renderDetail`, `renderGroup`, an
    own filter or editor, `title`, `subtitle`, `empty`). A text or a number is the table's own text (no slot, no
    React element); anything else is rendered by React itself as a child of the element in a slot (a
    `<span slot>` per content, no portal): the app's context reaches it, and it keeps its state from render to
    render.
  - The slots' names are the React keys: a cell's (`cell-<column>-<row key>`), a row's details and a group's header
    keep theirs; an own filter's control and an editor get a new one per call of the app's function (the table
    calls again for a control that starts anew).
  - How the two work together (`components/data-table/slot-channel.ts`, internal, no entry exports it): the hook
    gives the element, in place of a node, a slotted content (the slot's name and the React node); the element
    renders that slot, and tells which slots it has (`[slotsOf]()`, `[watchSlots]()`: only a change), with the
    label of a filter's or an editor's place, which the component renders beside the content, hidden. The component
    reads them with `useSyncExternalStore`: its render follows at once, before the browser paints, and needs no
    `react-dom`.
  - A render in which slots of the host go has two steps: the element tells the slots that stay, the host removes
    the rest (React, in the next microtask), then the element changes its tree and tells the new slots. While the
    old content is still among the element's children, each slot that goes or comes makes the browser assign all of
    them again: with 500 rows of 20 rendered columns the tree's change took 1.3 s, 25 ms without them. A render
    that waits gives way to a later one.
  - Measured (500 rows a page, `data-table.browser.test.tsx`): 3 rendered columns about 80 ms (texts: 55 ms), 20
    about 490 ms (texts: 245 ms): React's own work for the cells. The element with nodes of the app pages as fast
    as with texts (20 columns: 310 ms, `slots.browser.test.ts`).
  - Its types: the React entry's own where the content differs (`TableContent`, `TextContent`, `TableColumn`,
    `ColumnGroup`, `TableColumns`, `TableFilter`, `LabeledFilter`, `TableFilters`, `ColumnEditor`, `EditField`,
    `TableControllerOptions`, `TableController`; `DataTableProps`), the main entry's for the rest. The entry exports
    the builders too (the actions, the filters, the editors, `localPage()`, `localSource()`, …): one import for a
    React app.
