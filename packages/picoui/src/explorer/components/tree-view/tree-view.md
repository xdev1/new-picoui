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
import 'picoui/tree-view';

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
import type { TreeViewNode } from 'picoui/react';
import { TreeView } from 'picoui/react';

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
  return (
    <TreeView
      label="Folders"
      nodes={nodes}
      selected="contracts"
      style={{ width: '18rem' }}
    />
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { TreeViewNode } from 'picoui/vue';
import { TreeView } from 'picoui/vue';

const selected = ref('contracts');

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
</script>

<template>
  <TreeView v-model:selected="selected" label="Folders" :nodes="nodes" style="width: 18rem" />
</template>
```

## Icons

A node's `icon` is a CSS image (`url("…")` of an SVG), drawn in the color of the row's text.

```html example
<ui-tree-view label="Folders" selected="photos" style="width: 18rem"></ui-tree-view>
```

```ts example
import 'picoui/tree-view';

import { folderIcon, storageIcon } from './data.js';

const tree = document.querySelector('ui-tree-view')!;

tree.nodes = [
  {
    id: 'media',
    label: 'Media library',
    icon: storageIcon,
    children: [
      {
        id: 'photos',
        label: 'Photos',
        icon: folderIcon,
      },
      {
        id: 'videos',
        label: 'Videos',
        icon: folderIcon,
      },
    ],
  },
  {
    id: 'archive',
    label: 'Archive',
    icon: storageIcon,
  },
];
```

```tsx example
import type { TreeViewNode } from 'picoui/react';
import { TreeView } from 'picoui/react';

import { folderIcon, storageIcon } from './data.js';

const nodes: TreeViewNode[] = [
  {
    id: 'media',
    label: 'Media library',
    icon: storageIcon,
    children: [
      {
        id: 'photos',
        label: 'Photos',
        icon: folderIcon,
      },
      {
        id: 'videos',
        label: 'Videos',
        icon: folderIcon,
      },
    ],
  },
  {
    id: 'archive',
    label: 'Archive',
    icon: storageIcon,
  },
];

function Example() {
  return (
    <TreeView
      label="Folders"
      nodes={nodes}
      selected="photos"
      style={{ width: '18rem' }}
    />
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { TreeViewNode } from 'picoui/vue';
import { TreeView } from 'picoui/vue';

import { folderIcon, storageIcon } from './data.js';

const selected = ref('photos');

const nodes: TreeViewNode[] = [
  {
    id: 'media',
    label: 'Media library',
    icon: storageIcon,
    children: [
      {
        id: 'photos',
        label: 'Photos',
        icon: folderIcon,
      },
      {
        id: 'videos',
        label: 'Videos',
        icon: folderIcon,
      },
    ],
  },
  {
    id: 'archive',
    label: 'Archive',
    icon: storageIcon,
  },
];
</script>

<template>
  <TreeView v-model:selected="selected" label="Folders" :nodes="nodes" style="width: 18rem" />
</template>
```

## Badges

A node's `badge` is at the end of its row, e.g. a count: muted text, or a pill in a tone. Its `label` is what a screen
reader hears in place of the visible text.

```html example
<ui-tree-view label="Categories" selected="work" style="width: 18rem"></ui-tree-view>
```

```ts example
import 'picoui/tree-view';

const tree = document.querySelector('ui-tree-view')!;

tree.nodes = [
  {
    id: 'notes',
    label: 'Notes',
    badge: { text: '4', label: '4 notes' },
    children: [
      {
        id: 'work',
        label: 'Work',
        badge: { text: '12', label: '12 notes' },
      },
      {
        id: 'ideas',
        label: 'Ideas',
        badge: { text: 'New', tone: 'info' },
      },
      {
        id: 'travel',
        label: 'Travel',
      },
    ],
  },
  {
    id: 'archive',
    label: 'Archive',
    badge: { text: '128', label: '128 notes' },
  },
];
```

```tsx example
import type { TreeViewNode } from 'picoui/react';
import { TreeView } from 'picoui/react';

const nodes: TreeViewNode[] = [
  {
    id: 'notes',
    label: 'Notes',
    badge: { text: '4', label: '4 notes' },
    children: [
      {
        id: 'work',
        label: 'Work',
        badge: { text: '12', label: '12 notes' },
      },
      {
        id: 'ideas',
        label: 'Ideas',
        badge: { text: 'New', tone: 'info' },
      },
      {
        id: 'travel',
        label: 'Travel',
      },
    ],
  },
  {
    id: 'archive',
    label: 'Archive',
    badge: { text: '128', label: '128 notes' },
  },
];

function Example() {
  return (
    <TreeView
      label="Categories"
      nodes={nodes}
      selected="work"
      style={{ width: '18rem' }}
    />
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { TreeViewNode } from 'picoui/vue';
import { TreeView } from 'picoui/vue';

const selected = ref('work');

const nodes: TreeViewNode[] = [
  {
    id: 'notes',
    label: 'Notes',
    badge: { text: '4', label: '4 notes' },
    children: [
      {
        id: 'work',
        label: 'Work',
        badge: { text: '12', label: '12 notes' },
      },
      {
        id: 'ideas',
        label: 'Ideas',
        badge: { text: 'New', tone: 'info' },
      },
      {
        id: 'travel',
        label: 'Travel',
      },
    ],
  },
  {
    id: 'archive',
    label: 'Archive',
    badge: { text: '128', label: '128 notes' },
  },
];
</script>

<template>
  <TreeView v-model:selected="selected" label="Categories" :nodes="nodes" style="width: 18rem" />
</template>
```

## Disabled nodes

A `disabled` node cannot be selected. It still expands and collapses, so the nodes below it stay within reach.

```html example
<ui-tree-view label="Folders" selected="brand" style="width: 18rem"></ui-tree-view>
```

```ts example
import 'picoui/tree-view';

const tree = document.querySelector('ui-tree-view')!;

tree.nodes = [
  {
    id: 'marketing',
    label: 'Marketing',
    disabled: true,
    children: [
      { id: 'brand', label: 'Brand assets' },
      {
        id: 'campaigns',
        label: 'Campaigns',
        disabled: true,
      },
    ],
  },
  { id: 'projects', label: 'Projects' },
];
```

```tsx example
import type { TreeViewNode } from 'picoui/react';
import { TreeView } from 'picoui/react';

const nodes: TreeViewNode[] = [
  {
    id: 'marketing',
    label: 'Marketing',
    disabled: true,
    children: [
      { id: 'brand', label: 'Brand assets' },
      {
        id: 'campaigns',
        label: 'Campaigns',
        disabled: true,
      },
    ],
  },
  { id: 'projects', label: 'Projects' },
];

function Example() {
  return (
    <TreeView
      label="Folders"
      nodes={nodes}
      selected="brand"
      style={{ width: '18rem' }}
    />
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { TreeViewNode } from 'picoui/vue';
import { TreeView } from 'picoui/vue';

const selected = ref('brand');

const nodes: TreeViewNode[] = [
  {
    id: 'marketing',
    label: 'Marketing',
    disabled: true,
    children: [
      { id: 'brand', label: 'Brand assets' },
      {
        id: 'campaigns',
        label: 'Campaigns',
        disabled: true,
      },
    ],
  },
  { id: 'projects', label: 'Projects' },
];
</script>

<template>
  <TreeView v-model:selected="selected" label="Folders" :nodes="nodes" style="width: 18rem" />
</template>
```

## Node menus

A node's `menu` is its context menu: a right click on the node, or the ContextMenu key or Shift+F10 while it has the
focus. Its entries are a menu button's. A node without one keeps the browser's menu.

```html example
<ui-tree-view label="Folders" selected="brand" style="width: 18rem"></ui-tree-view>
<ui-text size="small"></ui-text>
```

```ts example
import type { MenuEntry } from 'picoui';
import 'picoui/text';
import 'picoui/tree-view';

const tree = document.querySelector('ui-tree-view')!;
const chosen = document.querySelector('ui-text')!;

const say = (text: string) => {
  chosen.textContent = text;
};

const menuOf = (label: string): MenuEntry[] => [
  { label: 'Rename', onSelect: () => say(`Rename ${label}`) },
  {
    label: 'Delete',
    danger: true,
    onSelect: () => say(`Delete ${label}`),
  },
];

tree.nodes = [
  {
    id: 'marketing',
    label: 'Marketing',
    menu: menuOf('Marketing'),
    children: [
      {
        id: 'brand',
        label: 'Brand assets',
        menu: menuOf('Brand assets'),
      },
    ],
  },
  { id: 'projects', label: 'Projects' },
];
```

```tsx example
import { useState } from 'react';

import type { MenuEntry, TreeViewNode } from 'picoui/react';
import { Text, TreeView } from 'picoui/react';

function Example() {
  const [chosen, setChosen] = useState('');

  const menuOf = (label: string): MenuEntry[] => [
    { label: 'Rename', onSelect: () => setChosen(`Rename ${label}`) },
    {
      label: 'Delete',
      danger: true,
      onSelect: () => setChosen(`Delete ${label}`),
    },
  ];

  const nodes: TreeViewNode[] = [
    {
      id: 'marketing',
      label: 'Marketing',
      menu: menuOf('Marketing'),
      children: [
        {
          id: 'brand',
          label: 'Brand assets',
          menu: menuOf('Brand assets'),
        },
      ],
    },
    { id: 'projects', label: 'Projects' },
  ];

  return (
    <>
      <TreeView
        label="Folders"
        nodes={nodes}
        selected="brand"
        style={{ width: '18rem' }}
      />
      <Text size="small">{chosen}</Text>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { MenuEntry, TreeViewNode } from 'picoui/vue';
import { Text, TreeView } from 'picoui/vue';

const selected = ref('brand');
const chosen = ref('');

const say = (text: string) => {
  chosen.value = text;
};

const menuOf = (label: string): MenuEntry[] => [
  { label: 'Rename', onSelect: () => say(`Rename ${label}`) },
  {
    label: 'Delete',
    danger: true,
    onSelect: () => say(`Delete ${label}`),
  },
];

const nodes: TreeViewNode[] = [
  {
    id: 'marketing',
    label: 'Marketing',
    menu: menuOf('Marketing'),
    children: [
      {
        id: 'brand',
        label: 'Brand assets',
        menu: menuOf('Brand assets'),
      },
    ],
  },
  { id: 'projects', label: 'Projects' },
];
</script>

<template>
  <TreeView v-model:selected="selected" label="Folders" :nodes="nodes" style="width: 18rem" />
  <Text size="small">{{ chosen }}</Text>
</template>
```

## Selection

A click on a node selects it and reports its id. The tree keeps the selection itself; the app only needs to listen.

```html example
<ui-tree-view label="Folders" selected="logos" style="width: 18rem"></ui-tree-view>
<p>Selected: <output>logos</output></p>
```

```ts example
import 'picoui/tree-view';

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

import { TreeView } from 'picoui/react';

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

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { TreeView } from 'picoui/vue';

import { folders } from './data.js';

const selected = ref('logos');
</script>

<template>
  <TreeView v-model:selected="selected" label="Folders" :nodes="folders" style="width: 18rem" />
  <p>Selected: <output>{{ selected }}</output></p>
</template>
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
import 'picoui/button';
import 'picoui/tree-view';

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

import { Button, TreeView } from 'picoui/react';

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

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, TreeView } from 'picoui/vue';

import { folderIds, folders } from './data.js';

const expanded = ref<readonly string[]>([]);
</script>

<template>
  <div class="app-buttons">
    <Button @click="expanded = folderIds">Expand all</Button>
    <Button @click="expanded = []">Collapse all</Button>
  </div>
  <TreeView v-model:expanded="expanded" label="Folders" :nodes="folders" style="width: 18rem" />
  <p>Expanded: <output>{{ expanded.length }}</output></p>
</template>
```
