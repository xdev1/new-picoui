# The app frame

- `AppFrameElement` (`<ui-app-frame>`): the frame of one app (a micro-app in a page, or in a cockpit's content): its header, and the app's
  content (the default slot) below it. Rendered with `shared/vdom/` (JSX) into its shadow root.
- The header's line: the app's icon (the slot `icon`, in the accent, without a ground), its title
  (`heading`, an `h1`), its modules as tabs, the slot `end`, Back and Forward. Below it the breadcrumb. A light
  surface (the theme's `backgroundColor`, a line below the line); not selectable. Sticky: in a frame as high as its
  content the header stays on top.
- The modules (`modules`: `AppFrameModule`, a link `AppFrameLink`: `id`, `label`, `href`, `icon?`, or a folder
  `AppFrameFolder`: `id`, `label`, `icon?`, `children`, links only: two levels at most), `active` the current one's
  id (also a folder's link): a button each, a pill (`aria-current="page"`: in the accent, on a light ground mixed
  from it; no line below, so they do not read like the tabs of the page below the header); a
  folder this package's menu button (`internal-app-frame-menu-button-<n>`) of its links as radio items, current
  while it holds the active one. The icons: see "Icons and content".
- `nav` (`AppFrameNav`, reflected; an invalid attribute is `tabs`, an invalid property throws): `tabs` (the default),
  `tree`, `rail` or `auto` (below). `tree`: a column at the frame's start (`13em`, a line at its
  end, sticky like the header) with the icon and the title (or the switcher) on top, on the line's height, the button
  that collapses it at that line's end, the modules below them; the header's line then has the breadcrumb first, the slot `end`, Back and Forward.
  - `subheading` (reflected): a short text below the title, small and muted, cut with an ellipsis. Only in the open
    column: the rail and the header's line have no room for it.
  - The modules there are this package's nav tree (`internal-app-frame-nav-tree-<n>`): a link an item, a folder's
    links the items of a folder of its label (`collapsed-folders`: open while it holds the active module, until the
    user opens or closes one). Its `navigate` is the frame's: stopped on the frame (only that of its own nav tree,
    not one in the app's content) and fired again with the frame's detail.
  - The active module in the accent, on a tint of it (the nav tree's `selection-appearance="accent"`), the rail's
    likewise.
  - The column and the rail are on the theme's `highlightBackgroundColor`, a light gray. The part `side`: a host
    names it for a view transition of its own, so the rail changes at once while the content beside it fades.
  - The icon is in the text color there (also in the rail).
  - The icon and the title are the tree's root: no line below them, the modules hang on a guide line from the icon, a
    folder like a subfolder of the nav tree (its internal attribute `data-rooted`). The root does not collapse.
    - Modules without any folder are a plain list: no guide line; the icon and the title are its headline, in the look
      of the nav tree's own (the icon in the accent, a line below, a bit wider than the modules' rows), in line with the
      modules' icons and texts.
  - The rail has on top, a line below it, the button that expands it (one that opens over the content: three lines,
    see below; one without modules: the icon); the
    title (or the switcher) is in the header's line then, before the breadcrumb.
    - The title is the breadcrumb's first entry there, in place of "Home", in the headline's look with a chevron after
      it: a button that leads to `homeHref`; on the app's start page (no crumbs) it is text. A rail without modules of an
      app without an icon has a house on top, which leads there too.
    - With a `switcher` the title is that menu's button, so "Home" stays in the breadcrumb, a short vertical line
      between them. With `hideBreadcrumb` the title is only text.
      Too long, the breadcrumb is cut first (the title at half of the line).
  - `collapsed` (reflected): the column as a rail (`3em`): a module its icon (else its label's initials in a
    frame) with its label as a tooltip, a folder a menu button of its links (`right-start`). The column's button (at the end of its top line; on top of the rail it made) switches it: the frame sets `collapsed` and fires `toggle` (a plain `Event`, not
    bubbling); the app keeps it, the frame stores nothing.
  - The open column is resizable, always: its edge (the part `divider`) is dragged, or moved with the arrow keys
    (`1em`, with Shift `5em`; Home and End to the limits); a double click puts it back to the width the app set.
    `sidebarWidth` (`sidebar-width`, reflected; `13em`) is a CSS length, shown at least `10em` wide and at most half of
    the frame; the user's moves set it in the unit it has. Then `resize` (a plain `Event`, not bubbling); the app keeps
    it, the frame stores nothing. The rail and the rail opened over the content are not resizable.
  - Opening and closing it slides (its width, 180 ms, like the nav tree's folders), its modules and the header's title
    and breadcrumb fade in; at once with reduced motion, and where the frame's width or `nav` changes the layout.
  - By the frame's own width (a `ResizeObserver`, in its `em`; unmeasured, as `collapsed` says): below `64em` always
    the rail, below `45em` no column (the tabs' narrow header with its modules' menu).
  - `rail`: always the rail (from `45em`; below, the tabs' narrow header): `collapsed` does
    nothing and `toggle` never fires.
  - A rail that always is one (`rail`, and `tree` below `64em`) opens over the content, which stays in its place: the
    three lines on top of it are the button (`appFrameExpand`), the sign users know for a navigation that opens; the
    title beside it leads home. Such a rail does not show the app's icon: between the three lines and the title it
    would be neither a brand nor a control.
    - The three lines turn into an × while it is open (180 ms, at once with reduced motion).
    - Open, only the modules slide out, as the nav tree (`13em`), below the header's line: the title and the
      breadcrumb stay, uncovered.
    - Closed by a choice, the button, Escape, a press or the focus outside; the focus in it goes back to the button.
      The user's for the moment: no property, no event, nothing for the app to keep.
  - `auto`: the column only where it fits open (from `64em`; the user may still collapse it), else the tabs with
    their own narrow steps; no rail of its own. Not the default: `tabs` is.
  - Texts: `appFrameCollapse`, `appFrameExpand`, `appFrameResize`.
- The title's switcher (`switcher`: `AppFrameLink`s, `activeSwitcherItem`, the attribute `active-switcher-item`):
  with entries the title is a menu button of the apps as radio items, this one checked; without, text.
- The breadcrumb: this package's (`internal-app-frame-breadcrumb-<n>`, see "The breadcrumb"), its entries "Home"
  (`appFrameHome`, a house before it; it leads to `homeHref`, `home-href`, `/` by default), then `crumbs` (`AppFrameCrumb`: `label`,
  `href?`); the last one is the current page (on the app's start page, without crumbs, "Home" is). The slot
  `crumb-<index>` replaces a crumb's label (a framework's content: a name that is loaded): passed on to the
  breadcrumb's slot of that entry. A click on an entry is the breadcrumb's `navigate`, which is the frame's.
  - `hideBreadcrumb` (`hide-breadcrumb`, reflected): no breadcrumb, for an app without pages below its modules (the
    explorer's home); a phone's header then keeps the icon and the title.
- The signed-in user (`user`: the top bar's `TopBarUser`, `pinned` without effect; `userMenu`: its menu): in the open
  column at its foot, the avatar, the name, the `detail` and, with a menu, a chevron at the end that points up; in the rail at its foot, and in the layouts without a
  column (`tabs`, narrower than `45em`) after the slot `end`, only the avatar, with the name as a tooltip. With a menu
  a button, the name and the detail on top of the menu (the slot `user-menu-header` replaces them), like the top bar's;
  without one no button.
- Back and Forward (`back`, `forward`: `AppFrameStep | null`, `{ page? }`; `null`: not possible, the button
  disabled; both `null`, the default: no buttons): this package's button (`internal-app-frame-button-<n>`), named
  "Back" or "Back to {page}" (also its tooltip: this package's, `internal-app-frame-tooltip-<n>`, see "The top bar").
- `closable` (reflected): a close button (×, the part `close`, "Close": `appFrameClose`) at the very end of the
  header's line, after Back and Forward, a short line between them; in every width. For an app that can be closed where
  it is shown (a task of a cockpit): the app sets it only then. A click fires `close` (a plain `Event`, not
  bubbling: the cockpit around it has a `close` of its own); the frame does nothing itself.
- It never changes the URL itself. A click on a module, a crumb, "Home" or an entry of the switcher fires the
  cancelable `navigate` (`AppFrameNavigateDetail`: `href`; bubbling, composed): a router cancels it and navigates
  itself, else the page is opened by script (`location.assign()`). Back and Forward fire the cancelable `back` and
  `forward`; not canceled, a step in the browser's history. All of them are buttons (see "The nav tree").
- By the header's own width (container queries, `app-frame-header`): below `56em` the tabs are one menu
  button (the current module's label, else "Modules"; a folder's links under its label); below `40em` no Back and
  Forward; below `37.5em` (a phone) one row: below the app's start page (`data-crumbs`) the crumb before the
  current one ("‹ Boards", at most 40% of the row; "Home" below a module's start) and the current page in place of
  the icon and the title (the breadcrumb's `compact`), the modules' menu as an icon, no breadcrumb line; on the
  start page the icon and the title. The one breadcrumb is shown in the row (the header's line `display: contents`),
  so a crumb's slot is used once.
  - `compact` is the only script of it: the stylesheet's query decides that the header is a phone's, and the frame
    reads what it did after each resize (a `ResizeObserver`), so the two never disagree.
- Another active module (`active` changed, by the app): the content fades in (350 ms; at once with reduced motion),
  so a change of the view is seen. Only a fade-in of what the app shows then, no cross-fade: the frame does not
  have the content before. Not the first content, and not a change of the content without another `active`.
- The content: `1em` below the header, filling the rest of the frame (`height: 100%`: the app gives the height);
  each slotted child grows and scrolls itself.
- The room at the sides is the frame's: `1em` beside the header and the content, none around the column of
  `nav="tree"` or its rail, which are at the frame's start edge. So the page around it gives it no padding: with
  `nav="auto"` it could not know which one shows.
  - Beside the column or its rail the line below the header is `0.5em` from the edges, like the one below the column's
    headline.
- Not in it: a link to a cockpit around it, a
  description in the switcher's entries, the names of the pages of Back and Forward as slots.
- Texts: `appFrameResize`, `appFrameClose`, `appFrameModules`, `appFrameHome`, `appFrameBack`, `appFrameForward`,
  `appFrameBackTo` (`{ page }`), `appFrameForwardTo` (`{ page }`).
- React: `AppFrame` (`heading`, `nav`, `collapsed` (controlled only when given), `onToggle(collapsed)`, `modules`,
  `active`, `homeHref`, `switcher`, `activeSwitcherItem`, `back`, `forward`, `children`, `ref`; `icon` and
  `endContent`: a `ReactNode` in a `<span slot>`; `crumbs`: the React entry's
  `AppFrameCrumb`, its `label` a `ReactNode`: a text is the element's, anything else in the crumb's slot).
  `closable` with `onClose()`. `onNavigate(href)`, `onBack()`, `onForward()`: the app's router; with one, the
  element's event is canceled. On the server only its children.
- Tests: `src/test/components/app-frame/` (`app-frame.test.ts`; `app-frame.browser.test.ts`: the header by its
  width), `src/test/react/app-frame.test.tsx`. Explorer: the page "App frame" (`src/explorer/components/app-frame/app-frame.md`,
  see "Pages written in Markdown"; its `data.ts`).
