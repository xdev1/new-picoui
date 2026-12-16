# Nav tree

The navigation of an app, e.g. in its sidebar: items in groups and folders, one of them active. The arrow keys move
through it, Enter opens an item.

## Items

The `items` are links: an `id`, a `label` and an `href`, and for most an `icon` (a CSS image). A click fires `navigate`
(React: `onNavigate`); the app's router takes it and sets the `active` item.

```html example
<nav style="width: 16rem">
  <ui-nav-tree active="home"></ui-nav-tree>
</nav>
```

```ts example
import '@local/picoui/nav-tree';

import { icons } from '../icons.js';

const tree = document.querySelector('ui-nav-tree')!;

tree.items = [
  { id: 'home', label: 'Home', href: '/', icon: icons.home },
  { id: 'employees', label: 'Employees', href: '/employees', icon: icons.users },
  { id: 'files', label: 'Files', href: '/files', icon: icons.folder },
];

tree.addEventListener('navigate', (event) => {
  event.preventDefault();
  tree.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import type { NavTreeItem } from '@local/picoui/react';
import { NavTree } from '@local/picoui/react';

import { icons } from '../icons.js';

const items: NavTreeItem[] = [
  { id: 'home', label: 'Home', href: '/', icon: icons.home },
  { id: 'employees', label: 'Employees', href: '/employees', icon: icons.users },
  { id: 'files', label: 'Files', href: '/files', icon: icons.folder },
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

## Groups and folders

An item names its `group`, a heading, and its `folder` inside the group, which collapses. Their order is the one of
their first item. `folders` gives a folder its icon.

```html example
<nav style="width: 16rem">
  <ui-nav-tree active="openings"></ui-nav-tree>
</nav>
```

```ts example
import '@local/picoui/nav-tree';

import { icons } from '../icons.js';

const tree = document.querySelector('ui-nav-tree')!;

tree.items = [
  { id: 'employees', label: 'Employees', href: '/employees', group: 'People' },
  { id: 'openings', label: 'Openings', href: '/openings', group: 'People', folder: 'Recruiting' },
  { id: 'candidates', label: 'Candidates', href: '/candidates', group: 'People', folder: 'Recruiting' },
  { id: 'files', label: 'Files', href: '/files', group: 'Administration' },
  { id: 'users', label: 'Users', href: '/users', group: 'Administration', folder: 'Access' },
  { id: 'roles', label: 'Roles', href: '/roles', group: 'Administration', folder: 'Access' },
];

tree.folders = [{ name: 'Recruiting', group: 'People', icon: icons.folder }];

tree.addEventListener('navigate', (event) => {
  event.preventDefault();
  tree.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import type { NavTreeFolder, NavTreeItem } from '@local/picoui/react';
import { NavTree } from '@local/picoui/react';

import { icons } from '../icons.js';

const items: NavTreeItem[] = [
  { id: 'employees', label: 'Employees', href: '/employees', group: 'People' },
  { id: 'openings', label: 'Openings', href: '/openings', group: 'People', folder: 'Recruiting' },
  { id: 'candidates', label: 'Candidates', href: '/candidates', group: 'People', folder: 'Recruiting' },
  { id: 'files', label: 'Files', href: '/files', group: 'Administration' },
  { id: 'users', label: 'Users', href: '/users', group: 'Administration', folder: 'Access' },
  { id: 'roles', label: 'Roles', href: '/roles', group: 'Administration', folder: 'Access' },
];

const folders: NavTreeFolder[] = [{ name: 'Recruiting', group: 'People', icon: icons.folder }];

function Example() {
  const [active, setActive] = useState('openings');

  return (
    <nav style={{ width: '16rem' }}>
      <NavTree items={items} folders={folders} active={active} onNavigate={setActive} />
    </nav>
  );
}
```

## Many groups

Two ways for a long navigation: the headings as toggles (`collapsible-groups`), or one group at a time, chosen in a
select (`group-display="select"`).

```html example
<div class="app-row">
  <nav style="width: 16rem">
    <ui-nav-tree active="employees" collapsible-groups></ui-nav-tree>
  </nav>
  <nav style="width: 16rem">
    <ui-nav-tree active="employees" group-display="select"></ui-nav-tree>
  </nav>
</div>
```

```ts example
import '@local/picoui/nav-tree';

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

import { NavTree } from '@local/picoui/react';

import { navItems } from './data.js';

function Example() {
  const [active, setActive] = useState('employees');

  return (
    <div className="app-row">
      <nav style={{ width: '16rem' }}>
        <NavTree items={navItems} active={active} onNavigate={setActive} collapsibleGroups />
      </nav>
      <nav style={{ width: '16rem' }}>
        <NavTree items={navItems} active={active} onNavigate={setActive} groupDisplay="select" />
      </nav>
    </div>
  );
}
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
import '@local/picoui/nav-tree';

const tree = document.querySelector('ui-nav-tree')!;

tree.items = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'time', label: 'Time tracking', href: '/time', badge: { text: '3', tone: 'info', label: '3 open requests' } },
  { id: 'candidates', label: 'Candidates', href: '/candidates', badge: { text: 'New', tone: 'success' } },
  { id: 'roles', label: 'Roles', href: '/roles', badge: { tone: 'danger', label: 'Needs attention' } },
  { id: 'files', label: 'Files', href: '/files' },
];

tree.marked = ['files'];

tree.addEventListener('navigate', (event) => {
  event.preventDefault();
  tree.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import type { NavTreeItem } from '@local/picoui/react';
import { NavTree } from '@local/picoui/react';

const items: NavTreeItem[] = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'time', label: 'Time tracking', href: '/time', badge: { text: '3', tone: 'info', label: '3 open requests' } },
  { id: 'candidates', label: 'Candidates', href: '/candidates', badge: { text: 'New', tone: 'success' } },
  { id: 'roles', label: 'Roles', href: '/roles', badge: { tone: 'danger', label: 'Needs attention' } },
  { id: 'files', label: 'Files', href: '/files' },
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

## Item menus

An item or a folder can have a `menu`: a ⋯ at the end of its row, also opened by a right click or Shift+F10.

```html example
<nav style="width: 16rem">
  <ui-nav-tree active="home"></ui-nav-tree>
</nav>
<p>Chosen: <output>nothing yet</output></p>
```

```ts example
import '@local/picoui/nav-tree';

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
  { id: 'home', label: 'Home', href: '/', menu: menuOf('Home') },
  { id: 'files', label: 'Files', href: '/files', menu: menuOf('Files') },
];

tree.addEventListener('navigate', (event) => {
  event.preventDefault();
  tree.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import type { NavTreeItem } from '@local/picoui/react';
import { NavTree } from '@local/picoui/react';

function Example() {
  const [active, setActive] = useState('home');
  const [chosen, setChosen] = useState('nothing yet');

  const menuOf = (label: string) => [
    { label: 'Open in a new tab', onSelect: () => setChosen(`Open ${label} in a new tab`) },
    { label: 'Add to favorites', onSelect: () => setChosen(`Add ${label} to the favorites`) },
  ];

  const items: NavTreeItem[] = [
    { id: 'home', label: 'Home', href: '/', menu: menuOf('Home') },
    { id: 'files', label: 'Files', href: '/files', menu: menuOf('Files') },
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
import '@local/picoui/nav-tree';

import { icons } from '../icons.js';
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

import { NavTree } from '@local/picoui/react';

import { icons } from '../icons.js';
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
        top={<em>Acme Corporate</em>}
        bottom="Version 1.2.3"
      />
    </nav>
  );
}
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
import '@local/picoui/nav-tree';

for (const tree of document.querySelectorAll('ui-nav-tree')) {
  tree.items = [
    { id: 'home', label: 'Home', href: '/' },
    { id: 'employees', label: 'Employees', href: '/employees' },
    { id: 'files', label: 'Files', href: '/files' },
  ];

  tree.addEventListener('navigate', (event) => {
    event.preventDefault();
    tree.active = event.detail.id;
  });
}
```

```tsx example
import { useState } from 'react';

import type { NavTreeDensity, NavTreeItem } from '@local/picoui/react';
import { NavTree } from '@local/picoui/react';

const densities: NavTreeDensity[] = ['compact', 'normal', 'comfortable'];

const items: NavTreeItem[] = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'employees', label: 'Employees', href: '/employees' },
  { id: 'files', label: 'Files', href: '/files' },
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
