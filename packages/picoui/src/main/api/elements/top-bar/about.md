# The top bar

- `TopBarElement` (`<ui-top-bar>`): one dark line with the brand, the navigation, the app's own content, the actions and the user. Rendered
  with `shared/vdom/` (JSX) into its shadow root.
- The navigation is the nav tree's data (`items`, `folders`, `active`; `NavTreeItem`), so an app shows the same
  navigation as a tree or as a bar:
  - An item without a group: an entry of the line, a button (icon, label, badge; its `description` the tooltip).
  - An entry's icon is `1em` of its label's text (14px), larger than the icons in its menus (`0.9em`).
  - The line shows its entries' icons only while it is short and plain: at most four entries, none of them with
    a menu (a group, a folder). Else only the labels: many icons and labels side by side, and icons beside
    chevrons, are hard to read. The entries in "More" count too, so the look does not change with the bar's
    width. The menus keep their icons. By the stylesheet alone (`:has()`): no property.
  - A tooltip is this package's tooltip element around its trigger (`internal-top-bar-tooltip-<n>`,
    `shared/tooltip.ts`: `withTooltip`), never a `title`: an entry's description, an action's label, the user's
    name. The cockpit's, the nav tree's and the app frame's likewise, each under its own tag. The top bar's and
    the cockpit's are on the bar's ground with a line around them (`::part(tooltip)`): the theme's, light on a dark
    surface, would not show below the bar on a light page.
  - A group: an entry (its icon, its name, a chevron) that opens a two-pane menu. The icon from `groups`
    (`NavTreeGroup`: `name`, `icon?`; found by its name), in the accent like the items'; without one, none.
  - A folder of the items without a group: an entry with a menu of one pane, with the folder's icon (`folders`).
  - The active item's entry (`aria-current="page"`) and the entry of the group that has it (`aria-current="true"`):
    bright, bold, underlined in the accent (a line close below the label, `0.5em` above the bar's edge).
  - An item's `menu` and a folder's `menu` are the nav tree's only.
  - An item's `action` (see "The nav tree") shows at the item in a menu's pane, at its end, a tab stop after the
    item; a click keeps the menu open. Not at an entry of the line, and not in "More".
- A two-pane menu: on the left the group's folders (icon, name; its items without a folder first, as "General",
  `topBarGeneral`), on the right the shown folder's items (icon, label, description of at most two lines, badge). All
  right panes lie in one grid cell (the hidden ones invisible and inert), so the menu keeps its height. A group of
  one pane: only the right side, with the folder's name as its heading (not when it is the entry's own name).
  - Folders with a `section` (`NavTreeFolder.section`) are below a heading of it, a line above: after the folders
    without one, a section's together, the sections by their first folder. For assistive tech the section is the
    folder's description (`aria-description`): a tablist has only tabs. Not in "More", and only the top bar's (so the
    cockpit's with `nav="top"`): the nav tree has its groups' headings.
  - Shown when it opens: the active item's folder, else the first. A mouse over a folder shows it after 120 ms (on
    its way to the right pane it does not switch); a click or the focus at once.
  - The disclosure pattern of site navigation (WAI), its own code (not `createMenu()`: buttons in a tablist and its
    tabpanel are no menu items): the entries are buttons with `aria-expanded`. A click opens and closes; while one is
    open, a mouse over another entry switches to it; no opening on hover alone. Closed by choosing an item, Escape
    (the focus back on the entry), a pointer down outside the menu and the entries, and the focus leaving the bar.
  - A `popover="manual"` in the top layer, placed by CSS anchor positioning (the entry's start edge, the bar's
    bottom; at the entry's end edge where there is no room): the bar's ground, a line on top, square corners, the
    shadow downwards; it fades in with a tiny move down (none with reduced motion).
- "More" (`topBarMore`): the entries that do not fit. The list wraps into a second row that is cut off; the wrapped
  entries are counted after each render and on a resize (a `ResizeObserver`), not shown and inert, and listed in this
  package's menu button at the end of the line (a group's items under its name).
- A click on an item (also one of "More") fires the cancelable `navigate` (`NavTreeNavigateDetail`), like the nav
  tree's; one that nobody canceled is opened by script (`location.assign()`).
- Keys: Left and Right (Home, End) between the entries that fit and "More"; Down on a group opens its menu and goes
  into it; in the menu Up and Down (Home, End) in a pane, Right into the items, Left back to the folder.
- The brand (only with `headline`): the logo (in the accent; the slot `logo`, else the default logo), the headline and the `subheadline` beside it on
  one baseline (cut first), then a thin divider. With `startHref` (`start-href`; `''`: none) it is a button, whose
  click fires `navigate` with the id `''`; one that nobody canceled is opened by script.
- The end of the line: the slot `end` (the app's own), then `actions` (`TopBarAction`: an icon button of this
  package with a tooltip; with `menu` a menu button, else `onSelect`), then `user` (`TopBarUser`: the picture, else
  the name's initials; `null`: none) with `userMenu` (a menu button; without a menu the avatar is no button).
- The user's menu has a header on top, a line below it: the avatar, the name and below it the `detail` (`user.tsx`,
  shared with the cockpit). The slot `user-menu-header` replaces it, only to look at: a menu has no controls but its
  items.
- The user's picture or initials: this package's avatar (`internal-top-bar-avatar-<n>`, the cockpit's
  `internal-cockpit-avatar-<n>`), `2em` with its button's border, on a stronger tint of the accent than the
  avatar's own (35% on the bar's ground, the initials in the text color): a page's tint would not show on the
  dark ground. Decoration for assistive tech: what it is in names the user.
- Its buttons and menus are this package's elements (`internal-top-bar-button-<n>`,
  `internal-top-bar-menu-button-<n>`). Their popups ("More", the actions, the user; `::part(menu)`) have the look of
  the two-pane menus: the bar's ground, a line on top, square corners, the shadow downwards, touching the line; a
  submenu beside its parent, a line around it. The items are the package's menu's.
- Always dark (`color-scheme: dark` on the bar and its menus): the theme's `light-dark()` values give their dark
  side, also in the popups and in the slots' content. Its ground is the theme's `darkBackgroundColor`. No light variant.
- Not in it: a search, an app switcher, a kebab menu, item menus, a taskbar; no phone layout of its own (in a narrow
  bar everything is in "More").
- Texts: `topBarNavigation` (the navigation's name), `topBarMore`, `topBarGeneral`, `topBarAccount` (`{ name }`).
- React: `TopBar` (its props as properties; `logo`, `endContent` in a `<span slot>` each; `onNavigate(id, href)` like
  the nav tree's; `ref`); on the server nothing.
- Tests: `src/test/react/app-frame-family.test.tsx`, `src/test/components/top-bar/` (`top-bar.test.ts`; `top-bar.browser.test.ts`: "More" and the popover need
  layout). Explorer: the page "Top bar" (`src/explorer/components/top-bar/top-bar.md`, see "Pages written in Markdown").
