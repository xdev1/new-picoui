# Nav tree

The navigation of an app, e.g. in its sidebar: items in groups and folders, one of them active. The arrow keys move
through it, Enter opens an item.

## Items

The `items` are links: an `id`, a `label` and an `href`, and for most an `icon` (a CSS image). A click fires `navigate`
(React: `onNavigate`, Vue: `@navigate`); the app's router takes it and sets the `active` item.

```html example
<nav style="width: 16rem">
  <ui-nav-tree active="home"></ui-nav-tree>
</nav>
```

```ts example
import 'picoui/nav-tree';

import { icons } from '../../icons.js';

const tree = document.querySelector('ui-nav-tree')!;

tree.items = [
  {
    id: 'home',
    label: 'Home',
    href: '/',
    icon: icons.home,
  },
  {
    id: 'employees',
    label: 'Employees',
    href: '/employees',
    icon: icons.users,
  },
  {
    id: 'files',
    label: 'Files',
    href: '/files',
    icon: icons.folder,
  },
];

tree.addEventListener('navigate', (event) => {
  event.preventDefault();
  tree.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import type { NavTreeItem } from 'picoui/react';
import { NavTree } from 'picoui/react';

import { icons } from '../../icons.js';

const items: NavTreeItem[] = [
  {
    id: 'home',
    label: 'Home',
    href: '/',
    icon: icons.home,
  },
  {
    id: 'employees',
    label: 'Employees',
    href: '/employees',
    icon: icons.users,
  },
  {
    id: 'files',
    label: 'Files',
    href: '/files',
    icon: icons.folder,
  },
];

function Example() {
  const [active, setActive] = useState('home');

  return (
    <nav style={{ width: '16rem' }}>
      <NavTree items={items} active={active} onNavigate={setActive} />
    </nav>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { NavTreeItem } from 'picoui/vue';
import { NavTree } from 'picoui/vue';

import { icons } from '../../icons.js';

const active = ref('home');

const items: NavTreeItem[] = [
  {
    id: 'home',
    label: 'Home',
    href: '/',
    icon: icons.home,
  },
  {
    id: 'employees',
    label: 'Employees',
    href: '/employees',
    icon: icons.users,
  },
  {
    id: 'files',
    label: 'Files',
    href: '/files',
    icon: icons.folder,
  },
];
</script>

<template>
  <nav style="width: 16rem">
    <NavTree :items="items" :active="active" @navigate="(id) => (active = id)" />
  </nav>
</template>
```

## Groups and folders

An item names its `group`, a heading, and its `folder` inside the group, which collapses. Their order is the one of
their first item. `folders` gives a folder its icon.

```html example
<nav style="width: 16rem">
  <ui-nav-tree active="openings"></ui-nav-tree>
</nav>
```

```ts example
import 'picoui/nav-tree';

import { icons } from '../../icons.js';

const tree = document.querySelector('ui-nav-tree')!;

tree.items = [
  {
    id: 'employees',
    label: 'Employees',
    href: '/employees',
    group: 'People',
  },
  {
    id: 'openings',
    label: 'Openings',
    href: '/openings',
    group: 'People',
    folder: 'Recruiting',
  },
  {
    id: 'candidates',
    label: 'Candidates',
    href: '/candidates',
    group: 'People',
    folder: 'Recruiting',
  },
  {
    id: 'files',
    label: 'Files',
    href: '/files',
    group: 'Administration',
  },
  {
    id: 'users',
    label: 'Users',
    href: '/users',
    group: 'Administration',
    folder: 'Access',
  },
  {
    id: 'roles',
    label: 'Roles',
    href: '/roles',
    group: 'Administration',
    folder: 'Access',
  },
];

tree.folders = [{
  name: 'Recruiting',
  group: 'People',
  icon: icons.folder,
}];

tree.addEventListener('navigate', (event) => {
  event.preventDefault();
  tree.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import type { NavTreeFolder, NavTreeItem } from 'picoui/react';
import { NavTree } from 'picoui/react';

import { icons } from '../../icons.js';

const items: NavTreeItem[] = [
  {
    id: 'employees',
    label: 'Employees',
    href: '/employees',
    group: 'People',
  },
  {
    id: 'openings',
    label: 'Openings',
    href: '/openings',
    group: 'People',
    folder: 'Recruiting',
  },
  {
    id: 'candidates',
    label: 'Candidates',
    href: '/candidates',
    group: 'People',
    folder: 'Recruiting',
  },
  {
    id: 'files',
    label: 'Files',
    href: '/files',
    group: 'Administration',
  },
  {
    id: 'users',
    label: 'Users',
    href: '/users',
    group: 'Administration',
    folder: 'Access',
  },
  {
    id: 'roles',
    label: 'Roles',
    href: '/roles',
    group: 'Administration',
    folder: 'Access',
  },
];

const folders: NavTreeFolder[] = [{
  name: 'Recruiting',
  group: 'People',
  icon: icons.folder,
}];

function Example() {
  const [active, setActive] = useState('openings');

  return (
    <nav style={{ width: '16rem' }}>
      <NavTree items={items} folders={folders} active={active} onNavigate={setActive} />
    </nav>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { NavTreeFolder, NavTreeItem } from 'picoui/vue';
import { NavTree } from 'picoui/vue';

import { icons } from '../../icons.js';

const active = ref('openings');

const items: NavTreeItem[] = [
  {
    id: 'employees',
    label: 'Employees',
    href: '/employees',
    group: 'People',
  },
  {
    id: 'openings',
    label: 'Openings',
    href: '/openings',
    group: 'People',
    folder: 'Recruiting',
  },
  {
    id: 'candidates',
    label: 'Candidates',
    href: '/candidates',
    group: 'People',
    folder: 'Recruiting',
  },
  {
    id: 'files',
    label: 'Files',
    href: '/files',
    group: 'Administration',
  },
  {
    id: 'users',
    label: 'Users',
    href: '/users',
    group: 'Administration',
    folder: 'Access',
  },
  {
    id: 'roles',
    label: 'Roles',
    href: '/roles',
    group: 'Administration',
    folder: 'Access',
  },
];

const folders: NavTreeFolder[] = [{
  name: 'Recruiting',
  group: 'People',
  icon: icons.folder,
}];
</script>

<template>
  <nav style="width: 16rem">
    <NavTree :items="items" :folders="folders" :active="active" @navigate="(id) => (active = id)" />
  </nav>
</template>
```

## Icons of the framework

With the React components an `icon` may also be a React element, with the Vue components a node of Vue's: an icon of an
icon library, or the app's own. It gets the color of its place by `currentColor`. The same for every `icon` of the
library: a menu's, a tree view's, an action's of the top bar and of the data table.

```tsx example only
import type { ReactNode } from 'react';
import { useState } from 'react';

import type { NavTreeItem } from 'picoui/react';
import { NavTree } from 'picoui/react';

// As an icon library has them, e.g. `import { IconHome } from '@tabler/icons-react'`.
function LineIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

function IconHome() {
  return (
    <LineIcon>
      <path d="M5 12H3l9-9l9 9h-2M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7M9 21v-6h6v6" />
    </LineIcon>
  );
}

function IconMail({ unread }: { unread: boolean }) {
  return (
    <LineIcon>
      <path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l9 6l9-6" />
      {unread && <circle cx="20" cy="5" r="4" fill="crimson" stroke="none" />}
    </LineIcon>
  );
}

function Example() {
  const [active, setActive] = useState('home');
  const [unread, setUnread] = useState(true);

  const items: NavTreeItem[] = [
    {
      id: 'home',
      label: 'Home',
      href: '/',
      icon: <IconHome />,
    },
    {
      id: 'mail',
      label: 'Mail',
      href: '/mail',
      icon: <IconMail unread={unread} />,
    },
  ];

  return (
    <nav style={{ width: '16rem' }}>
      <NavTree
        items={items}
        active={active}
        onNavigate={(id) => {
          setActive(id);
          setUnread(unread && id !== 'mail');
        }}
      />
    </nav>
  );
}
```

```vue example home-icon.vue
<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 12H3l9-9l9 9h-2M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7M9 21v-6h6v6" />
  </svg>
</template>
```

```vue example mail-icon.vue
<script setup lang="ts">
defineProps<{ unread: boolean }>();
</script>

<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l9 6l9-6" />
    <circle v-if="unread" cx="20" cy="5" r="4" fill="crimson" stroke="none" />
  </svg>
</template>
```

```vue example
<script setup lang="ts">
import { computed, h, ref } from 'vue';

import type { NavTreeItem } from 'picoui/vue';
import { NavTree } from 'picoui/vue';

import HomeIcon from './home-icon.vue';
import MailIcon from './mail-icon.vue';

const active = ref('home');
const unread = ref(true);

const items = computed((): NavTreeItem[] => [
  {
    id: 'home',
    label: 'Home',
    href: '/',
    icon: h(HomeIcon),
  },
  {
    id: 'mail',
    label: 'Mail',
    href: '/mail',
    icon: h(MailIcon, { unread: unread.value }),
  },
]);

function open(id: string) {
  active.value = id;
  unread.value = unread.value && id !== 'mail';
}
</script>

<template>
  <nav style="width: 16rem">
    <NavTree :items="items" :active="active" @navigate="open" />
  </nav>
</template>
```

## Many groups

Two ways for a long navigation: the headings as toggles (`group-display="collapsible"`), or one group at a
time, chosen in a select (`group-display="select"`).

```html example
<div class="app-row">
  <nav style="width: 16rem">
    <ui-nav-tree active="employees" group-display="collapsible"></ui-nav-tree>
  </nav>
  <nav style="width: 16rem">
    <ui-nav-tree active="employees" group-display="select"></ui-nav-tree>
  </nav>
</div>
```

```ts example
import 'picoui/nav-tree';

import { navItems } from './data.js';

for (const tree of document.querySelectorAll('ui-nav-tree')) {
  tree.items = navItems;

  tree.addEventListener('navigate', (event) => {
    event.preventDefault();
    tree.active = event.detail.id;
  });
}
```

```tsx example
import { useState } from 'react';

import { NavTree } from 'picoui/react';

import { navItems } from './data.js';

function Example() {
  const [active, setActive] = useState('employees');

  return (
    <div className="app-row">
      <nav style={{ width: '16rem' }}>
        <NavTree items={navItems} active={active} onNavigate={setActive} groupDisplay="collapsible" />
      </nav>
      <nav style={{ width: '16rem' }}>
        <NavTree items={navItems} active={active} onNavigate={setActive} groupDisplay="select" />
      </nav>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { NavTree } from 'picoui/vue';

import { navItems } from './data.js';

const active = ref('employees');
</script>

<template>
  <div class="app-row">
    <nav style="width: 16rem">
      <NavTree :items="navItems" :active="active" group-display="collapsible" @navigate="(id) => (active = id)" />
    </nav>
    <nav style="width: 16rem">
      <NavTree :items="navItems" :active="active" group-display="select" @navigate="(id) => (active = id)" />
    </nav>
  </div>
</template>
```

## Collapsed folders

In a long navigation the folders start closed (`collapsed-folders`), but the one with the active item; it follows
the active item until the user opens or closes a folder.

```html example
<nav style="width: 16rem">
  <ui-nav-tree active="openings" collapsed-folders></ui-nav-tree>
</nav>
```

```ts example
import 'picoui/nav-tree';

import { navItems } from './data.js';

const tree = document.querySelector('ui-nav-tree')!;

tree.items = navItems;

tree.addEventListener('navigate', (event) => {
  event.preventDefault();
  tree.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import { NavTree } from 'picoui/react';

import { navItems } from './data.js';

function Example() {
  const [active, setActive] = useState('openings');

  return (
    <nav style={{ width: '16rem' }}>
      <NavTree items={navItems} active={active} onNavigate={setActive} collapsedFolders />
    </nav>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { NavTree } from 'picoui/vue';

import { navItems } from './data.js';

const active = ref('openings');
</script>

<template>
  <nav style="width: 16rem">
    <NavTree :items="navItems" :active="active" collapsed-folders @navigate="(id) => (active = id)" />
  </nav>
</template>
```

## Subfolders

A folder may be in a folder (a folder's `folder`): a row of it, its items a bit indented, without a guide line. One
level: the top bar and the cockpit show a subfolder's items in its folder.

```html example
<nav style="width: 16rem">
  <ui-nav-tree active="columns"></ui-nav-tree>
</nav>
```

```ts example
import 'picoui/nav-tree';

import type { NavTreeFolder, NavTreeItem } from 'picoui';

const tree = document.querySelector('ui-nav-tree')!;

const items: NavTreeItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    href: '#overview',
    folder: 'Reports',
  },
  {
    id: 'columns',
    label: 'Columns',
    href: '#columns',
    folder: 'Tables',
  },
  {
    id: 'filters',
    label: 'Filters',
    href: '#filters',
    folder: 'Tables',
  },
  {
    id: 'exports',
    label: 'Exports',
    href: '#exports',
    folder: 'Reports',
  },
];

const folders: NavTreeFolder[] = [{ name: 'Tables', folder: 'Reports' }];

tree.items = items;
tree.folders = folders;

tree.addEventListener('navigate', (event) => {
  event.preventDefault();
  tree.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import type { NavTreeFolder, NavTreeItem } from 'picoui/react';
import { NavTree } from 'picoui/react';

const items: NavTreeItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    href: '#overview',
    folder: 'Reports',
  },
  {
    id: 'columns',
    label: 'Columns',
    href: '#columns',
    folder: 'Tables',
  },
  {
    id: 'filters',
    label: 'Filters',
    href: '#filters',
    folder: 'Tables',
  },
  {
    id: 'exports',
    label: 'Exports',
    href: '#exports',
    folder: 'Reports',
  },
];

const folders: NavTreeFolder[] = [{ name: 'Tables', folder: 'Reports' }];

function Example() {
  const [active, setActive] = useState('columns');

  return (
    <nav style={{ width: '16rem' }}>
      <NavTree items={items} folders={folders} active={active} onNavigate={setActive} />
    </nav>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { NavTreeFolder, NavTreeItem } from 'picoui/vue';
import { NavTree } from 'picoui/vue';

const items: NavTreeItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    href: '#overview',
    folder: 'Reports',
  },
  {
    id: 'columns',
    label: 'Columns',
    href: '#columns',
    folder: 'Tables',
  },
  {
    id: 'filters',
    label: 'Filters',
    href: '#filters',
    folder: 'Tables',
  },
  {
    id: 'exports',
    label: 'Exports',
    href: '#exports',
    folder: 'Reports',
  },
];

const folders: NavTreeFolder[] = [{ name: 'Tables', folder: 'Reports' }];

const active = ref('columns');
</script>

<template>
  <nav style="width: 16rem">
    <NavTree :items="items" :folders="folders" :active="active" @navigate="(id) => (active = id)" />
  </nav>
</template>
```

## Badges and marks

A `badge` is at the end of an item's row: a text, or a dot without one. Its `label` says in words what it means. The
items in `marked` have a dot after their label, e.g. what is open.

```html example
<nav style="width: 16rem">
  <ui-nav-tree active="home"></ui-nav-tree>
</nav>
```

```ts example
import 'picoui/nav-tree';

const tree = document.querySelector('ui-nav-tree')!;

tree.items = [
  {
    id: 'home',
    label: 'Home',
    href: '/',
  },
  {
    id: 'time',
    label: 'Time tracking',
    href: '/time',
    badge: {
      text: '3',
      tone: 'info',
      label: '3 open requests',
    },
  },
  {
    id: 'candidates',
    label: 'Candidates',
    href: '/candidates',
    badge: { text: 'New', tone: 'success' },
  },
  {
    id: 'roles',
    label: 'Roles',
    href: '/roles',
    badge: { tone: 'danger', label: 'Needs attention' },
  },
  {
    id: 'files',
    label: 'Files',
    href: '/files',
  },
];

tree.marked = ['files'];

tree.addEventListener('navigate', (event) => {
  event.preventDefault();
  tree.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import type { NavTreeItem } from 'picoui/react';
import { NavTree } from 'picoui/react';

const items: NavTreeItem[] = [
  {
    id: 'home',
    label: 'Home',
    href: '/',
  },
  {
    id: 'time',
    label: 'Time tracking',
    href: '/time',
    badge: {
      text: '3',
      tone: 'info',
      label: '3 open requests',
    },
  },
  {
    id: 'candidates',
    label: 'Candidates',
    href: '/candidates',
    badge: { text: 'New', tone: 'success' },
  },
  {
    id: 'roles',
    label: 'Roles',
    href: '/roles',
    badge: { tone: 'danger', label: 'Needs attention' },
  },
  {
    id: 'files',
    label: 'Files',
    href: '/files',
  },
];

const marked = ['files'];

function Example() {
  const [active, setActive] = useState('home');

  return (
    <nav style={{ width: '16rem' }}>
      <NavTree items={items} marked={marked} active={active} onNavigate={setActive} />
    </nav>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { NavTreeItem } from 'picoui/vue';
import { NavTree } from 'picoui/vue';

const active = ref('home');

const items: NavTreeItem[] = [
  {
    id: 'home',
    label: 'Home',
    href: '/',
  },
  {
    id: 'time',
    label: 'Time tracking',
    href: '/time',
    badge: {
      text: '3',
      tone: 'info',
      label: '3 open requests',
    },
  },
  {
    id: 'candidates',
    label: 'Candidates',
    href: '/candidates',
    badge: { text: 'New', tone: 'success' },
  },
  {
    id: 'roles',
    label: 'Roles',
    href: '/roles',
    badge: { tone: 'danger', label: 'Needs attention' },
  },
  {
    id: 'files',
    label: 'Files',
    href: '/files',
  },
];
</script>

<template>
  <nav style="width: 16rem">
    <NavTree :items="items" :marked="['files']" :active="active" @navigate="(id) => (active = id)" />
  </nav>
</template>
```

## Item menus

An item or a folder can have a `menu`: a ⋯ at the end of its row, also opened by a right click or Shift+F10.

```html example
<nav style="width: 16rem">
  <ui-nav-tree active="home"></ui-nav-tree>
</nav>
<p>Chosen: <output>nothing yet</output></p>
```

```ts example
import 'picoui/nav-tree';

const tree = document.querySelector('ui-nav-tree')!;
const output = document.querySelector('output')!;

const menuOf = (label: string) => [
  {
    label: 'Open in a new tab',
    onSelect: () => {
      output.value = `Open ${label} in a new tab`;
    },
  },
  {
    label: 'Add to favorites',
    onSelect: () => {
      output.value = `Add ${label} to the favorites`;
    },
  },
];

tree.items = [
  {
    id: 'home',
    label: 'Home',
    href: '/',
    menu: menuOf('Home'),
  },
  {
    id: 'files',
    label: 'Files',
    href: '/files',
    menu: menuOf('Files'),
  },
];

tree.addEventListener('navigate', (event) => {
  event.preventDefault();
  tree.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import type { NavTreeItem } from 'picoui/react';
import { NavTree } from 'picoui/react';

function Example() {
  const [active, setActive] = useState('home');
  const [chosen, setChosen] = useState('nothing yet');

  const menuOf = (label: string) => [
    {
      label: 'Open in a new tab',
      onSelect: () => setChosen(`Open ${label} in a new tab`),
    },
    {
      label: 'Add to favorites',
      onSelect: () => setChosen(`Add ${label} to the favorites`),
    },
  ];

  const items: NavTreeItem[] = [
    {
      id: 'home',
      label: 'Home',
      href: '/',
      menu: menuOf('Home'),
    },
    {
      id: 'files',
      label: 'Files',
      href: '/files',
      menu: menuOf('Files'),
    },
  ];

  return (
    <>
      <nav style={{ width: '16rem' }}>
        <NavTree items={items} active={active} onNavigate={setActive} />
      </nav>
      <p>
        Chosen: <output>{chosen}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { NavTreeItem } from 'picoui/vue';
import { NavTree } from 'picoui/vue';

const active = ref('home');
const chosen = ref('nothing yet');

const menuOf = (label: string) => [
  {
    label: 'Open in a new tab',
    onSelect: () => (chosen.value = `Open ${label} in a new tab`),
  },
  {
    label: 'Add to favorites',
    onSelect: () => (chosen.value = `Add ${label} to the favorites`),
  },
];

const items: NavTreeItem[] = [
  {
    id: 'home',
    label: 'Home',
    href: '/',
    menu: menuOf('Home'),
  },
  {
    id: 'files',
    label: 'Files',
    href: '/files',
    menu: menuOf('Files'),
  },
];
</script>

<template>
  <nav style="width: 16rem">
    <NavTree :items="items" :active="active" @navigate="(id) => (active = id)" />
  </nav>
  <p>Chosen: <output>{{ chosen }}</output></p>
</template>
```

## Item actions

An item can have an `action`: an icon button at the end of its row, beside the item, for something to do with it that
does not lead to it. With `pressed` it is a toggle, which stays in sight while it is on. The top bar shows it at the
items in its menus.

```html example
<nav style="width: 16rem">
  <ui-nav-tree active="home"></ui-nav-tree>
</nav>
<p>Favorites: <output>none</output></p>
```

```ts example
import 'picoui/nav-tree';

import { icons } from '../../icons.js';

const tree = document.querySelector('ui-nav-tree')!;
const output = document.querySelector('output')!;
const favorites = new Set<string>();

const pages = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'files', label: 'Files', href: '/files' },
  { id: 'people', label: 'People', href: '/people' },
];

function show() {
  tree.items = pages.map((page) => ({
    ...page,
    action: {
      icon: icons.star,
      label: favorites.has(page.id) ? 'Remove from the favorites' : 'Add to the favorites',
      pressed: favorites.has(page.id),
      onSelect: () => {
        if (!favorites.delete(page.id)) {
          favorites.add(page.id);
        }

        show();
      },
    },
  }));

  output.value = [...favorites].join(', ') || 'none';
}

show();

tree.addEventListener('navigate', (event) => {
  event.preventDefault();
  tree.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import type { NavTreeItem } from 'picoui/react';
import { NavTree } from 'picoui/react';

import { icons } from '../../icons.js';

const pages = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'files', label: 'Files', href: '/files' },
  { id: 'people', label: 'People', href: '/people' },
];

function Example() {
  const [active, setActive] = useState('home');
  const [favorites, setFavorites] = useState<readonly string[]>([]);

  const toggle = (id: string) =>
    setFavorites((before) => (before.includes(id) ? before.filter((each) => each !== id) : [...before, id]));

  const items: NavTreeItem[] = pages.map((page) => ({
    ...page,
    action: {
      icon: icons.star,
      label: favorites.includes(page.id) ? 'Remove from the favorites' : 'Add to the favorites',
      pressed: favorites.includes(page.id),
      onSelect: () => toggle(page.id),
    },
  }));

  return (
    <>
      <nav style={{ width: '16rem' }}>
        <NavTree items={items} active={active} onNavigate={setActive} />
      </nav>
      <p>
        Favorites: <output>{favorites.join(', ') || 'none'}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { computed, ref } from 'vue';

import type { NavTreeItem } from 'picoui/vue';
import { NavTree } from 'picoui/vue';

import { icons } from '../../icons.js';

const pages = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'files', label: 'Files', href: '/files' },
  { id: 'people', label: 'People', href: '/people' },
];

const active = ref('home');
const favorites = ref<string[]>([]);

function toggle(id: string) {
  favorites.value = favorites.value.includes(id)
    ? favorites.value.filter((each) => each !== id)
    : [...favorites.value, id];
}

const items = computed<NavTreeItem[]>(() =>
  pages.map((page) => ({
    ...page,
    action: {
      icon: icons.star,
      label: favorites.value.includes(page.id) ? 'Remove from the favorites' : 'Add to the favorites',
      pressed: favorites.value.includes(page.id),
      onSelect: () => toggle(page.id),
    },
  }))
);
</script>

<template>
  <nav style="width: 16rem">
    <NavTree :items="items" :active="active" @navigate="(id) => (active = id)" />
  </nav>
  <p>Favorites: <output>{{ favorites.join(', ') || 'none' }}</output></p>
</template>
```

## Headline and fixed parts

The `headline` with its icon is above the list. The content of `top` and `bottom` stays in its place while the list
scrolls between them.

```html example
<nav class="app-sidebar">
  <ui-nav-tree active="employees" headline="Back Office">
    <em slot="top">Acme Corporate</em>
    <span slot="bottom">Version 1.2.3</span>
  </ui-nav-tree>
</nav>
```

```ts example
import 'picoui/nav-tree';

import { icons } from '../../icons.js';
import { navItems } from './data.js';

const tree = document.querySelector('ui-nav-tree')!;

tree.headlineIcon = icons.building;
tree.items = navItems;

tree.addEventListener('navigate', (event) => {
  event.preventDefault();
  tree.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import { NavTree } from 'picoui/react';

import { icons } from '../../icons.js';
import { navItems } from './data.js';

function Example() {
  const [active, setActive] = useState('employees');

  return (
    <nav className="app-sidebar">
      <NavTree
        headline="Back Office"
        headlineIcon={icons.building}
        items={navItems}
        active={active}
        onNavigate={setActive}
        topContent={<em>Acme Corporate</em>}
        bottomContent="Version 1.2.3"
      />
    </nav>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { NavTree } from 'picoui/vue';

import { icons } from '../../icons.js';
import { navItems } from './data.js';

const active = ref('employees');
</script>

<template>
  <nav class="app-sidebar">
    <NavTree
      headline="Back Office"
      :headline-icon="icons.building"
      :items="navItems"
      :active="active"
      @navigate="(id) => (active = id)"
    >
      <template #top><em>Acme Corporate</em></template>
      <template #bottom>Version 1.2.3</template>
    </NavTree>
  </nav>
</template>
```

## Density

The `density` is the height of the rows: `compact`, `normal` (the default) or `comfortable`.

```html example
<div class="app-row">
  <nav style="width: 12rem"><ui-nav-tree active="home" density="compact"></ui-nav-tree></nav>
  <nav style="width: 12rem"><ui-nav-tree active="home"></ui-nav-tree></nav>
  <nav style="width: 12rem"><ui-nav-tree active="home" density="comfortable"></ui-nav-tree></nav>
</div>
```

```ts example
import 'picoui/nav-tree';

for (const tree of document.querySelectorAll('ui-nav-tree')) {
  tree.items = [
    {
      id: 'home',
      label: 'Home',
      href: '/',
    },
    {
      id: 'employees',
      label: 'Employees',
      href: '/employees',
    },
    {
      id: 'files',
      label: 'Files',
      href: '/files',
    },
  ];

  tree.addEventListener('navigate', (event) => {
    event.preventDefault();
    tree.active = event.detail.id;
  });
}
```

```tsx example
import { useState } from 'react';

import type { NavTreeDensity, NavTreeItem } from 'picoui/react';
import { NavTree } from 'picoui/react';

const densities: NavTreeDensity[] = ['compact', 'normal', 'comfortable'];

const items: NavTreeItem[] = [
  {
    id: 'home',
    label: 'Home',
    href: '/',
  },
  {
    id: 'employees',
    label: 'Employees',
    href: '/employees',
  },
  {
    id: 'files',
    label: 'Files',
    href: '/files',
  },
];

function Example() {
  const [active, setActive] = useState('home');

  return (
    <div className="app-row">
      {densities.map((density) => (
        <nav key={density} style={{ width: '12rem' }}>
          <NavTree items={items} active={active} onNavigate={setActive} density={density} />
        </nav>
      ))}
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { NavTreeDensity, NavTreeItem } from 'picoui/vue';
import { NavTree } from 'picoui/vue';

const active = ref('home');
const densities: NavTreeDensity[] = ['compact', 'normal', 'comfortable'];

const items: NavTreeItem[] = [
  {
    id: 'home',
    label: 'Home',
    href: '/',
  },
  {
    id: 'employees',
    label: 'Employees',
    href: '/employees',
  },
  {
    id: 'files',
    label: 'Files',
    href: '/files',
  },
];
</script>

<template>
  <div class="app-row">
    <nav v-for="density in densities" :key="density" style="width: 12rem">
      <NavTree :items="items" :active="active" :density="density" @navigate="(id) => (active = id)" />
    </nav>
  </div>
</template>
```

## Selection appearance

How the active item shows: in the accent (`accent`, the default) or on a gray ground, in the text color (`neutral`).

```html example
<div class="app-row">
  <nav style="width: 12rem"><ui-nav-tree active="home"></ui-nav-tree></nav>
  <nav style="width: 12rem"><ui-nav-tree active="home" selection-appearance="neutral"></ui-nav-tree></nav>
</div>
```

```ts example
import 'picoui/nav-tree';

for (const tree of document.querySelectorAll('ui-nav-tree')) {
  tree.items = [
    {
      id: 'home',
      label: 'Home',
      href: '/',
    },
    {
      id: 'employees',
      label: 'Employees',
      href: '/employees',
    },
    {
      id: 'files',
      label: 'Files',
      href: '/files',
    },
  ];

  tree.addEventListener('navigate', (event) => {
    event.preventDefault();
    tree.active = event.detail.id;
  });
}
```

```tsx example
import { useState } from 'react';

import type { NavTreeItem, SelectionAppearance } from 'picoui/react';
import { NavTree } from 'picoui/react';

const appearances: SelectionAppearance[] = ['accent', 'neutral'];

const items: NavTreeItem[] = [
  {
    id: 'home',
    label: 'Home',
    href: '/',
  },
  {
    id: 'employees',
    label: 'Employees',
    href: '/employees',
  },
  {
    id: 'files',
    label: 'Files',
    href: '/files',
  },
];

function Example() {
  const [active, setActive] = useState('home');

  return (
    <div className="app-row">
      {appearances.map((appearance) => (
        <nav key={appearance} style={{ width: '12rem' }}>
          <NavTree items={items} active={active} onNavigate={setActive} selectionAppearance={appearance} />
        </nav>
      ))}
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { NavTreeItem, SelectionAppearance } from 'picoui/vue';
import { NavTree } from 'picoui/vue';

const active = ref('home');
const appearances: SelectionAppearance[] = ['accent', 'neutral'];

const items: NavTreeItem[] = [
  {
    id: 'home',
    label: 'Home',
    href: '/',
  },
  {
    id: 'employees',
    label: 'Employees',
    href: '/employees',
  },
  {
    id: 'files',
    label: 'Files',
    href: '/files',
  },
];
</script>

<template>
  <div class="app-row">
    <nav v-for="appearance in appearances" :key="appearance" style="width: 12rem">
      <NavTree :items="items" :active="active" :selection-appearance="appearance" @navigate="(id) => (active = id)" />
    </nav>
  </div>
</template>
```

## In another language

Its own texts, e.g. the name of the items without a group, are in the language of the app root; the labels are the
app's. `germanI18n` is the app's `I18nAdapter`, here with the messages of `picoui/locales/de.json`.

```html example
<ui-app-root>
  <nav style="width: 16rem">
    <ui-nav-tree active="home" group-display="select"></ui-nav-tree>
  </nav>
</ui-app-root>
```

```ts example
import 'picoui/app-root';
import 'picoui/nav-tree';

import { germanI18n } from '../../i18n.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;

const tree = document.querySelector('ui-nav-tree')!;

tree.items = [
  {
    id: 'home',
    label: 'Startseite',
    href: '/',
  },
  {
    id: 'employees',
    label: 'Mitarbeitende',
    href: '/employees',
    group: 'Personal',
  },
  {
    id: 'openings',
    label: 'Stellen',
    href: '/openings',
    group: 'Personal',
    folder: 'Bewerbungen',
  },
  {
    id: 'candidates',
    label: 'Bewerber',
    href: '/candidates',
    group: 'Personal',
    folder: 'Bewerbungen',
  },
  {
    id: 'users',
    label: 'Benutzer',
    href: '/users',
    group: 'Verwaltung',
  },
];

tree.addEventListener('navigate', (event) => {
  event.preventDefault();
  tree.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import type { NavTreeItem } from 'picoui/react';
import { AppRoot, NavTree } from 'picoui/react';

import { germanI18n } from '../../i18n.js';

const items: NavTreeItem[] = [
  {
    id: 'home',
    label: 'Startseite',
    href: '/',
  },
  {
    id: 'employees',
    label: 'Mitarbeitende',
    href: '/employees',
    group: 'Personal',
  },
  {
    id: 'openings',
    label: 'Stellen',
    href: '/openings',
    group: 'Personal',
    folder: 'Bewerbungen',
  },
  {
    id: 'candidates',
    label: 'Bewerber',
    href: '/candidates',
    group: 'Personal',
    folder: 'Bewerbungen',
  },
  {
    id: 'users',
    label: 'Benutzer',
    href: '/users',
    group: 'Verwaltung',
  },
];

function Example() {
  const [active, setActive] = useState('home');

  return (
    <AppRoot i18n={germanI18n}>
      <nav style={{ width: '16rem' }}>
        <NavTree items={items} active={active} onNavigate={setActive} groupDisplay="select" />
      </nav>
    </AppRoot>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { NavTreeItem } from 'picoui/vue';
import { AppRoot, NavTree } from 'picoui/vue';

import { germanI18n } from '../../i18n.js';

const active = ref('home');

const items: NavTreeItem[] = [
  {
    id: 'home',
    label: 'Startseite',
    href: '/',
  },
  {
    id: 'employees',
    label: 'Mitarbeitende',
    href: '/employees',
    group: 'Personal',
  },
  {
    id: 'openings',
    label: 'Stellen',
    href: '/openings',
    group: 'Personal',
    folder: 'Bewerbungen',
  },
  {
    id: 'candidates',
    label: 'Bewerber',
    href: '/candidates',
    group: 'Personal',
    folder: 'Bewerbungen',
  },
  {
    id: 'users',
    label: 'Benutzer',
    href: '/users',
    group: 'Verwaltung',
  },
];
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <nav style="width: 16rem">
      <NavTree :items="items" :active="active" group-display="select" @navigate="(id) => (active = id)" />
    </nav>
  </AppRoot>
</template>
```
