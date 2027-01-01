# The nav tree

- `NavTreeElement` (`<ui-nav-tree>`): the navigation
  tree of a sidebar: the groups as headings, the folders (collapsible, with an icon and a count, their items along a
  guide line), the items as buttons. No landmark of its own: the app wraps it in a `<nav>`. No resizing, no rail, no
  search.
- Rendered with `shared/vdom/` (JSX, like the data table) into its shadow root.
- `items` (`NavTreeItem`: `id`, `label`, `href`, `icon?`, `description?` the tooltip (this package's tooltip element around the item,
  `internal-nav-tree-tooltip-<n>`, see "The top bar"; for assistive tech the item's description), `group?`, `folder?`, `menu?`,
  `badge?`), `folders` (`NavTreeFolder`: a folder's `icon` and `menu`, found by its `name` and `group`; its `section` is only the top bar's), `active`
  (the attribute; `aria-current="page"`, a mark at the start edge), `marked` (ids: a dot after the label),
  `collapsed-folders`, `group-display`, `density`. Invalid attributes are the default, invalid properties throw.
- The order: the groups by their first item, the items without a group first (a line in place of their heading); in
  a group its items in the given order, an item without a folder at its place, a folder at its first item's
  (`groups.ts`: `entriesOf`). The top bar and the cockpit put a group's items without a folder first (`foldersOf`):
  their menus and the start page's sections.
- Beside a folder, an item without one has the room of the folder's chevron before it, and the folder's icon size
  and gap: its icon and its text are in line with the folder's (`data-aligned` on its row). In a group without
  folders the items keep their own.
- A click on an item fires the cancelable `navigate` (`NavTreeNavigateDetail`: `id`, `href`; bubbling, composed): a
  router cancels it and navigates itself, else the item is opened by script (`location.assign()`). The tree never
  changes `active` itself.
- Nothing that navigates is a link (`<a href>`), in the nav tree, the top bar and the cockpit alike (the items, the
  cards, the tasks, the top bar's brand): they are buttons, so the browser shows no URL in its status line (at the window's
  bottom, over a taskbar). So no "open in a new tab" and no "copy link" from the navigation.
- An icon (see "Icons and content") has its row's text color (the active item's: the accent).
- A folder's items are a level deeper: their icons `0.25em` before the folder's text. They hang on its guide line
  (below the folder's chevron, `0.25em` below it), which ends at the last item's branch: a branch (`1px`, the divider color) from the line to each
  item, none for the active one (its mark is on the line, `2px` from its highlight); the items `2.125em` high, a bit
  lower than those outside a folder (a `density` and a touch screen set their own).
- A subfolder: a folder in a folder (`NavTreeFolder.folder`, the name of the folder it is in, in the same group;
  an item's `folder` is its innermost one, `folderPathOf` of `groups.ts`). A row of its folder at its first item's
  place, on the folder's guide line with a branch to its toggle's middle (none for the row of the active item, but a
  subfolder's); its items on a guide line of its own below its chevron, with branches, like a folder's. It opens and closes like a folder (its own
  state, `collapsed-folders` too), the keys as in a tree. One level only: a folder in a subfolder shows in the
  subfolder. The folder's count has its subfolders' items. The top bar's menus and the cockpit's start page and pinned
  groups show a subfolder's items in its folder (`outerFolderOf`).
- `data-rooted` (internal, set by the app frame): the top rows hang on a guide line too, below a root the host shows
  above the tree; a folder then looks like a subfolder.
- `group-display` (`groupDisplay`: `NavTreeGroupDisplay`; `sections` by default: every group under its heading):
  one property for how the groups show, so no setting does nothing (toggles of headings a select hides).
- `group-display="collapsible"`: the group headings are toggles with a count ("Other", `navTreeOther`, for the items without
  a group). Open by default: the active item's group, the one without a name, and all while there are at most 30
  items. Folders are always collapsible, open by default; with
  `collapsed-folders` (`collapsedFolders`, for a long navigation) only the active item's folder, which follows
  `active` until the user opens or closes a folder himself. Open and closed are kept while the element lives, nothing
  across visits.
- Opening and closing slides (a grid row from `0fr` to `1fr`, 180 ms, none with reduced motion); closed, the items
  are `inert` and `aria-hidden`.
- `group-display="select"`: one group at a time, chosen in this package's select field on top
  (`internal-nav-tree-select-field-<n>`, always with a value, its label `navTreeGroup` only for assistive tech), the
  chosen group's items below without its heading. With one group only: as sections. The chosen group follows the
  active item.
- A row's menu (`menu` of an item or a folder: `MenuEntry`s, the menu button's): this package's menu button at the
  row's end (`internal-nav-tree-menu-button-<n>`: a ⋯, subtle, named "Actions for {label}", `navTreeActionsFor`; no
  tab stop: one per row would be too many), shown on hover and with the focus in the row, always on a touch screen;
  and this package's context menu around the row (`internal-nav-tree-context-menu-<n>`: the right click, the
  ContextMenu key, Shift+F10). No menus of its own.
- An item's action (`action`: `NavTreeAction`, `icon`, `label`, `pressed?`, `onSelect`): something to do with the
  item that does not lead to it (to pin it, a favorite). This package's subtle button with only the icon
  (`internal-nav-tree-button-<n>`) at the row's end, before the ⋯ of a menu; a sibling of the item's button, never in
  it. Named by its `label`, also its tooltip; with `pressed` a toggle (`aria-pressed`). Always there, so it is found: dimmed
  until the pointer or the focus is in the row, and in the accent on a tint of it while pressed. A tab stop of its own:
  no key of the tree leads to it. Its state is the app's: new items for a change. One per item; a folder has none.
  The button is `actionOf()` of `parts.tsx`, the top bar's too.
- A badge (`NavTreeBadge`: `text`, `tone`, `label`) at the end of a row: `neutral` muted text, the other tones a
  pill (`info` the accent, `danger` the danger color; `warning` and `success` fixed, the design language's status
  colors; the same pill as the badge element's, `shared/badge-styles.ts`), without text a dot; a `label` is read in place of the visible badge.
- Keys: Up and Down (Home, End) move between the items and toggles shown (not the menu buttons); at an end the key
  is left to the host. Right and Left as in a tree (the other way round right-to-left): on a closed toggle Right
  opens, Left goes to the parent's toggle; on an open one Right goes to its first item, Left closes; on an item Left
  goes to its folder's or group's toggle.
- `headline` (an attribute; `''`: none): a row on top, a plain text (no heading: the tree does not know its level in
  the page), with `headline-icon` before it (an attribute, `headlineIcon`: an icon like the rows', in the accent,
  `1.25em`; `''`: none; a framework's only as the property). With a headline, a line below the fixed head
  (the headline, the slot `top`, the group select), `0.75em` out on both sides like the list.
- Slots `top` and `bottom` (a filter; links, a user row): fixed above and below the list, their room only
  with content. With a height from the app (a flex item, or `height`), only the list scrolls
  (`overscroll-behavior: none`); without one, the tree is as tall as its content. The list reaches `0.75em` out on
  both sides (the app's padding), so the active item's mark is not cut off.
  - The list keeps the wheel (`overscroll-behavior: none`) only while it scrolls (measured, a `ResizeObserver`):
    the rule on a list as high as its content would keep the wheel from the scroll area around the tree.
- The look from the package's theme, no keys of its own: the text color and the font inherited, the active item (with
  its icon) in the accent, the other icons in the text color, hover on `hoverBackgroundColor`, the rows' radius the buttons'. In a dark surface
  (`color-scheme: dark` on a parent) the theme's `light-dark()` values give its dark side. `density`: `compact`,
  `normal`, `comfortable`; a touch screen has rows of `2.75em` whatever the density.
- `selection-appearance` (`selectionAppearance`: `SelectionAppearance`, the data table's type; reflected): `accent`
  (the default, unlike the data table's) as above, or `neutral`: the active item on a light tint of its text color (6%), its text,
  its icon and its mark in the text color, also a text under the pointer (on a tint of 4%: both
  show on a gray surface too). The headline's icon and the badges keep
  their colors.
- React: `NavTree` (its props as properties; `topContent`, `bottomContent` in a `<span slot>` each;
  `onNavigate(id, href)`: the app's router, with it the element's `navigate` is canceled; `ref`); on the server
  nothing.
- Tests: `src/test/components/nav-tree/` (`nav-tree.test.ts`; `nav-tree.browser.test.ts`: the alignment), `src/test/react/app-frame-family.test.tsx`. Explorer: the page "Nav tree"
  (`src/explorer/components/nav-tree/nav-tree.md`, see "Pages written in Markdown"; its `data.ts`).
