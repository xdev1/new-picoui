# The cockpit

- `CockpitElement` (`<ui-cockpit>`): the
  frame of an app: its navigation, the app's content (the default slot) and a start page. Rendered with
  `shared/vdom/` (JSX) into its shadow root.
- One set of data for all its parts: `items`, `folders`, `active` (the nav tree's), `groups`, `headline`,
  `subheadline`, `actions`, `user`, `userMenu` (the top bar's); the slots `logo`, `end`, `user-menu-header`
  (on top of the user's menu wherever it is: the bar, the sidebar's foot, the head line) and `start-page`.
- `nav` (`CockpitNav`; an invalid attribute is `top`, an invalid property throws):
  - `top` (the default): this package's top bar (`internal-cockpit-top-bar-<n>`) over the content, the app's slots
    passed on to it (a `<slot>` in each of its slots).
  - `side`: a dark sidebar (`16.25em`, the top bar's ground, `color-scheme: dark`) beside the content: the brand
    (the headline above the subheadline), this package's nav tree (`internal-cockpit-nav-tree-<n>`; it scrolls), the
    slot `end`, and a foot with the user (the avatar, the name, the `detail`; with `userMenu` a menu button that opens
    upwards) and the actions.
  - Narrower than 720px (its own width, a `ResizeObserver`), whatever `nav`: a dark head line (a ☰ button in the
    accent, the headline) over the content, and the sidebar as a drawer: a modal `<dialog>` at the start edge that slides in
    (none with reduced motion), with a close button in its brand line. Closed by a choice (`navigate`), the close
    button, Escape and a click on the backdrop.
    - What the app pins (`pinned: true`) is at the head line's end, at hand without the drawer: a group
      (`NavTreeGroup`: a button with its icon in the accent, else its name's initials, and this package's menu of its
      items, those without a folder first, then a section per folder; the group stays in the drawer's tree), an
      action (`TopBarAction`) and the user (`TopBarUser`: only the avatar, with `userMenu` a menu button). Each
      with its name as a tooltip (this package's, `internal-cockpit-tooltip-<n>`, see "The top bar"), like the
      foot's actions. A pinned
      action and the pinned user are not in the drawer's foot then. Outside the narrow layout `pinned` does
      nothing.
- It fills its container (`height: 100%`; the app gives the height, `100dvh` for the window); only the content
  scrolls (`overscroll-behavior: none`), on the theme's `backgroundColor`.
- The start page (`startPage`, `start-page`): while `active` is `''`, in place of the app's content (the slot stays,
  hidden): the headline as its title with the subheadline, a filter, and the items as cards (this package's card button each,
  `internal-cockpit-card-button-<n>`, see "The card button": the item's icon, label and description; without an `href`, so
  the click is the cockpit's `navigate`), in the nav tree's order: the items without a group first (no heading), then a group's items without a
  folder (the group's name), then each folder (its name and icon). At most `67.5em` wide, cards of at least `15em`.
  - The filter (this package's text field, `internal-cockpit-text-field-<n>`, clearable; its label only for
    assistive tech): every word must be in the label, the description, the group or the folder (`shared/search.ts`,
    the quick search's matching); sections without a
    match go, "Nothing matches your search." (`cockpitNoMatches`) when none is left. Enter opens the first card,
    Escape clears it, Down goes to the first card. It is emptied when an item becomes active.
  - The slot `start-page`: the app's own start page, in place of the whole built-in one (title, filter, cards);
    shown like it, and "Home" leads to it. Read from the element's children at each render, so the cards never
    show before it. No way to add to the built-in page: an app that wants the cards in its own page makes them.
  - The navigation's first entry leads to it: "Home" (`cockpitStart`, Tabler's `home`; to `startHref`,
    `start-href`, `#` by default), in the top bar, the sidebar's tree and the drawer; the current one while `active`
    is `''`. For the navigation an item without a group whose id is `''` (its click fires `navigate` with that id),
    put before the app's `items`, which stay as they are (the cards, the tasks); the same array while nothing of it
    changed. Always with a start page: no switch.
    - `startLabel` (`start-label`) and `startIcon` (`start-icon`, an `IconContent`; a framework's only as the
      property): the entry's name and icon of the app's own, e.g. "Dashboard"; `''` (the default): "Home" and the
      house. The label is the app's text, in its language: picoui does not translate it.
  - The brand (the top bar's, the sidebar's, the head line's title) is no button: "Home" is the one way there. The
    cockpit gives its top bar no `startHref`; the top bar on its own keeps its brand button.
  - Built in, not an element of its own: the app writes nothing for it and gives its data once.
- The cockpit never changes `active` itself, and loads nothing: a click on an item, a card, a task or "Home"
  fires the cancelable `navigate` (`NavTreeNavigateDetail`), the app's router sets `active` and the content; one
  that nobody canceled is opened by script (`location.assign()`). All of them are buttons (see "The nav tree").
- The taskbar: with open items (`open`: their ids, in the taskbar's order; a property, `[]` by default; an id of no
  item is not shown), a bar below the content (`2.75em`, on `hoverBackgroundColor`, a line on top), in both `nav`s,
  not in the narrow layout.
  - `pages` (`CockpitPage`: `id`, `label`, `href`, `icon?`; a property, `[]` by default): the pages that are no items
    (the app's settings), so not in the navigation and not on the start page; `open` may have their ids too, and one
    is the current task while `active` is its id.
  - The open items are the app's, like `active`: it adds an item it opened and removes one on `close`
    (`CockpitCloseDetail`: `id`; bubbling, composed, not cancelable). The cockpit opens and closes nothing itself.
  - A task: a button (the item's icon in the accent, else its label's initials in a frame; the label, cut with an
    ellipsis; no tooltip) whose click fires `navigate`, and a close button (×, "Close {label}":
    on the active task, under the pointer and with the focus in the task; always without hover). At most `12.5em`
    wide, at least `6em`: then the bar scrolls sideways (`overscroll-behavior-x: none`), the active task kept in
    view.
  - A task's context menu (this package's context menu element around it, `internal-cockpit-context-menu-<n>`: the
    right click, the ContextMenu key and Shift+F10 on a task; `task-menu.ts`: `taskMenuOf`): Close, Close others,
    Close to the right, Close all, each with an icon (Close: Tabler's ×; the others the package's own, in the line
    icons' style: a task as a small upright tab, an × for what goes). An entry that would close nothing more than
    "Close" is left out. Each closed task is a `close`, in the taskbar's order with the active one last: the app
    shows another item only once. No ⋯ button (the tasks are narrow).
  - The active task like a tab hanging from the content: the content's ground, a line in the accent on top,
    `aria-current="page"`.
  - A toolbar (`role="toolbar"`, "Open pages") with one tab stop (the active task, else the first): Left and Right
    (the other way round right-to-left), Home and End move between the tasks; Delete closes the focused one, so does
    a middle click. A task closed from inside the bar (the app sets `open` while `close` is dispatched): the focus
    goes to the task with the tab stop.
  - `nav="side"`: the open items are the nav tree's `marked` (a dot after their labels).
- A search of the whole app is the quick search (`<ui-quick-search>`), an element of its own beside the cockpit,
  which knows nothing of it: one of the `actions` opens it (`pinned`, so also in the narrow layout's head line), and
  it takes the cockpit's `items` (see "The quick search").
- Not in it: an app switcher, a rail, a bottom bar, loading of apps, settings menus.
- Texts: `cockpitNavigation`, `cockpitOpenNavigation`, `cockpitCloseNavigation`, `cockpitFilter`, `cockpitNoMatches`, `cockpitStart`,
  `cockpitOpenItems`, `cockpitClose` (`{ label }`), `cockpitTaskClose`, `cockpitTaskCloseOthers`,
  `cockpitTaskCloseRight`, `cockpitTaskCloseAll`.
- React: `Cockpit` (its props as properties; `logo`, `endContent` in a `<span slot>` each; `startPage`: `true`, or an element, the app's own start page (in the slot `start-page`, by `rowSlot`); `children` the app's content;
  `onNavigate(id, href)` like the nav tree's, `onClose(id)` on `close`; `ref`); on the server only its children.
- Tests: `src/test/react/app-frame-family.test.tsx`, `src/test/components/cockpit/` (`cockpit.test.ts`; `cockpit.browser.test.ts`: the narrow layout and the
  drawer need layout). Explorer: the page "Cockpit" (`src/explorer/components/cockpit/cockpit.md`, see "Pages written in Markdown").
