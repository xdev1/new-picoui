# Tree view

A tree of nodes of any depth, one of them selected: folders, categories, an outline.

## Live demo

```html live
<ui-tree-view label="Folders" selected="contracts" style="width: 18rem"></ui-tree-view>
```

```ts live
import 'picoui/tree-view';

import { folders } from './data.js';

document.querySelector('ui-tree-view')!.nodes = folders;
```

## When to use

- Data that is a tree, of which the user picks one node: the folders of a file center, a product's categories.
- Beside a list or a form that shows what the chosen node has.

When not:

- The navigation of an app, with links, groups and badges: the [nav tree](#nav-tree).
- A flat list with one value to pick: a select field, see [Choices](#choices), or a [radio group](#radio-group).
- Rows with columns: the [data table](#data-table) and its groups.

## Features

- **Nodes as data**: `nodes`, each with an id, a label and its children. See [Nodes](#tree-view/nodes).
- **Icons**: per node, also a framework's. See [Icons](#tree-view/icons).
- **Disabled nodes**: not to select, still to expand. See [Disabled nodes](#tree-view/disabled-nodes).
- **Node menus**: a context menu per node. See [Node menus](#tree-view/node-menus).
- **Selection**: `selected`, and a `select` event the app may cancel. See [Selection](#tree-view/selection).
- **Expanded nodes**: read and set by the app. See [Expanded nodes](#tree-view/expanded-nodes).

## Keyboard

The tree is one tab stop.

| Key                  | What it does                                   |
| -------------------- | ---------------------------------------------- |
| Arrow Up, Arrow Down | To the previous and the next node that shows   |
| Arrow Right          | Expands the node; expanded, to its first child |
| Arrow Left           | Collapses the node; collapsed, to its parent   |
| Home, End            | To the first and the last node                 |
| Enter, Space         | Selects the node                               |

## Good to know

- The path to the selected node is expanded, so it always shows; the user may collapse it again.
- A click on the selected node expands or collapses it, like its chevron.
- One node is selected at most: there are no checkboxes and no several nodes.
