# The tree view

- `TreeViewElement` (`<ui-tree-view>`): a tree of nodes of any depth, one of them selected: folders, categories, an
  outline. Not the nav tree, which is a navigation of links in groups and folders.
- `nodes` (a property: `TreeViewNode` with `id`, `label`, `icon` (see "Icons and content"), `disabled`,
  `menu`, `children`), `selected` (an attribute, reflected; `''`: none), `expanded` (a property: the ids of the
  expanded nodes; set: exactly these), `label` (the tree's name for assistive tech).
- A node's `badge` (`NavTreeBadge`, the nav tree's type, look and stylesheet, `navTreeBadgeCss`): at the end of its
  row, e.g. a count; `neutral` muted text without a pill, its `label` read in place of the visible badge. Only a
  display; the count is the app's (the tree does not count a node's children).
- The user: a click on a node (Enter, Space) fires `select` (`detail.id`, cancelable) and selects it; a click on the
  selected node expands or collapses it, like its chevron, and fires `toggle` (the app reads `expanded`). A disabled
  node is not selected, and still expands.
- A node's `menu` (`MenuEntry`s, the menu button's): its context menu, this package's context menu element
  around the tree (`internal-tree-view-context-menu-<n>`): the right click, the ContextMenu key and Shift+F10 on the
  node, which takes the focus. A node without one: the browser's own menu. No ⋯ button in the row.
- The element keeps which nodes are expanded, and expands the path to the selected node whenever that one or the
  nodes change (so it shows); the user may collapse it again.
- ARIA's tree: `role="tree"`, a node an `<li role="treeitem">` (`aria-level`, `aria-selected`, `aria-expanded` only
  with children, `aria-disabled`) with its row and, while expanded, its children's `<ul role="group">`. One tab stop
  (the node focused last, else the selected one, else the first); the arrows up and down through the nodes that
  show, right expands or moves to the first child, left collapses or moves to the parent, Home and End.
- A render builds the list anew and gives the focus back to its node. The look from the package's theme, no keys of
  its own; no texts. The part `tree`.
- React: `TreeView` (`nodes`, `label`, `selected` and `expanded` controlled only when given, `onSelect(id)`,
  `onToggle(expanded)`, `ref`); on the server nothing.
- Tests: `src/test/components/tree-view/tree-view.test.ts`, `src/test/react/tree-view.test.tsx`. Explorer: the page
  "Tree view" in "Data" (`src/explorer/components/tree-view/tree-view.md`, see "Pages written in Markdown"; its `data.ts`); the file center's side tree and Move dialog.
- Later, not in it: see "Later".
