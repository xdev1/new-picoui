# Tree view

A tree of nodes of any depth, one of them selected: folders, categories, an outline. With the keyboard, the arrows move
through the tree and expand or collapse a node, Enter selects it.

## Nodes

The tree's `nodes` are data, not markup: each has an `id`, a `label` and the nodes below it (`children`). The path to the
`selected` node is expanded. The tree's own `label` names it for assistive technology.

```html example
<ui-tree-view label="Folders" selected="contracts" style="width: 18rem"></ui-tree-view>
```

```ts example
import '@local/picoui/tree-view';

const tree = document.querySelector('ui-tree-view')!;

tree.nodes = [
  {
    id: 'documents',
    label: 'Documents',
    children: [
      { id: 'contracts', label: 'Contracts' },
      { id: 'templates', label: 'Templates' },
    ],
  },
  { id: 'projects', label: 'Projects' },
];
```

```tsx example
import type { TreeViewNode } from '@local/picoui/react';
import { TreeView } from '@local/picoui/react';

const nodes: TreeViewNode[] = [
  {
    id: 'documents',
    label: 'Documents',
    children: [
      { id: 'contracts', label: 'Contracts' },
      { id: 'templates', label: 'Templates' },
    ],
  },
  { id: 'projects', label: 'Projects' },
];

function Example() {
  return <TreeView label="Folders" nodes={nodes} selected="contracts" style={{ width: '18rem' }} />;
}
```

## Icons

A node's `icon` is a CSS image (`url("…")` of an SVG), drawn in the color of the row's text.

```html example
<ui-tree-view label="Folders" selected="photos" style="width: 18rem"></ui-tree-view>
```

```ts example
import '@local/picoui/tree-view';

import { folderIcon, storageIcon } from './data.js';

const tree = document.querySelector('ui-tree-view')!;

tree.nodes = [
  {
    id: 'media',
    label: 'Media library',
    icon: storageIcon,
    children: [
      { id: 'photos', label: 'Photos', icon: folderIcon },
      { id: 'videos', label: 'Videos', icon: folderIcon },
    ],
  },
  { id: 'archive', label: 'Archive', icon: storageIcon },
];
```

```tsx example
import type { TreeViewNode } from '@local/picoui/react';
import { TreeView } from '@local/picoui/react';

import { folderIcon, storageIcon } from './data.js';

const nodes: TreeViewNode[] = [
  {
    id: 'media',
    label: 'Media library',
    icon: storageIcon,
    children: [
      { id: 'photos', label: 'Photos', icon: folderIcon },
      { id: 'videos', label: 'Videos', icon: folderIcon },
    ],
  },
  { id: 'archive', label: 'Archive', icon: storageIcon },
];

function Example() {
  return <TreeView label="Folders" nodes={nodes} selected="photos" style={{ width: '18rem' }} />;
}
```

## Disabled nodes

A `disabled` node cannot be selected. It still expands and collapses, so the nodes below it stay within reach.

```html example
<ui-tree-view label="Folders" selected="brand" style="width: 18rem"></ui-tree-view>
```

```ts example
import '@local/picoui/tree-view';

const tree = document.querySelector('ui-tree-view')!;

tree.nodes = [
  {
    id: 'marketing',
    label: 'Marketing',
    disabled: true,
    children: [
      { id: 'brand', label: 'Brand assets' },
      { id: 'campaigns', label: 'Campaigns', disabled: true },
    ],
  },
  { id: 'projects', label: 'Projects' },
];
```

```tsx example
import type { TreeViewNode } from '@local/picoui/react';
import { TreeView } from '@local/picoui/react';

const nodes: TreeViewNode[] = [
  {
    id: 'marketing',
    label: 'Marketing',
    disabled: true,
    children: [
      { id: 'brand', label: 'Brand assets' },
      { id: 'campaigns', label: 'Campaigns', disabled: true },
    ],
  },
  { id: 'projects', label: 'Projects' },
];

function Example() {
  return <TreeView label="Folders" nodes={nodes} selected="brand" style={{ width: '18rem' }} />;
}
```

## Selection

A click on a node selects it and reports its id. The tree keeps the selection itself; the app only needs to listen.

```html example
<ui-tree-view label="Folders" selected="logos" style="width: 18rem"></ui-tree-view>
<p>Selected: <output>logos</output></p>
```

```ts example
import '@local/picoui/tree-view';

import { folders } from './data.js';

const tree = document.querySelector('ui-tree-view')!;
const output = document.querySelector('output')!;

tree.nodes = folders;

tree.addEventListener('select', (event) => {
  output.value = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import { TreeView } from '@local/picoui/react';

import { folders } from './data.js';

function Example() {
  const [selected, setSelected] = useState('logos');

  return (
    <>
      <TreeView
        label="Folders"
        nodes={folders}
        selected={selected}
        onSelect={setSelected}
        style={{ width: '18rem' }}
      />
      <p>
        Selected: <output>{selected}</output>
      </p>
    </>
  );
}
```

## Expanded nodes

`expanded` has the ids of the expanded nodes. The user changes them with the chevrons, the app by setting them.

```html example
<ui-button data-expand>Expand all</ui-button>
<ui-button data-collapse>Collapse all</ui-button>
<ui-tree-view label="Folders" style="width: 18rem"></ui-tree-view>
<p>Expanded: <output>0</output></p>
```

```ts example
import '@local/picoui/button';
import '@local/picoui/tree-view';

import { folderIds, folders } from './data.js';

const tree = document.querySelector('ui-tree-view')!;
const output = document.querySelector('output')!;

function expand(ids: readonly string[]) {
  tree.expanded = ids;
  output.value = String(ids.length);
}

tree.nodes = folders;

tree.addEventListener('toggle', () => {
  output.value = String(tree.expanded.length);
});

document.querySelector('[data-expand]')!.addEventListener('click', () => expand(folderIds));
document.querySelector('[data-collapse]')!.addEventListener('click', () => expand([]));
```

```tsx example
import { useState } from 'react';

import { Button, TreeView } from '@local/picoui/react';

import { folderIds, folders } from './data.js';

function Example() {
  const [expanded, setExpanded] = useState<readonly string[]>([]);

  return (
    <>
      <Button onClick={() => setExpanded(folderIds)}>Expand all</Button>{' '}
      <Button onClick={() => setExpanded([])}>Collapse all</Button>
      <TreeView
        label="Folders"
        nodes={folders}
        expanded={expanded}
        onToggle={setExpanded}
        style={{ width: '18rem' }}
      />
      <p>
        Expanded: <output>{expanded.length}</output>
      </p>
    </>
  );
}
```
