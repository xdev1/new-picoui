# Menus

A button with a menu, and the context menu of an area. The entries are data (`items`), not markup: actions, checkbox and
radio items, sections and submenus. With the keyboard, ↓ opens a menu, typing jumps to an item, Escape closes it.

## Actions

An item has a `label` and what it does (`onSelect`), and may have an `icon`, a `shortcut` (only shown) and the look of a
`danger`. An entry with `items` is a section, separated by a line, with a `label` or without.

```html example
<ui-menu-button>Actions</ui-menu-button>
<p>Chosen: <output>nothing yet</output></p>
```

```ts example
import 'picoui/menu-button';

import { icons } from '../../icons.js';

const output = document.querySelector('output')!;

const choose = (text: string) => () => {
  output.value = text;
};

document.querySelector('ui-menu-button')!.items = [
  {
    label: 'Edit',
    icon: icons.edit,
    shortcut: 'E',
    onSelect: choose('Edit'),
  },
  {
    label: 'Duplicate',
    icon: icons.copy,
    shortcut: 'Ctrl D',
    onSelect: choose('Duplicate'),
  },
  {
    label: 'Organize',
    items: [
      { label: 'Archive', disabled: true },
      { label: 'Move to…', onSelect: choose('Move to…') },
    ],
  },
  {
    items: [{
      label: 'Delete',
      icon: icons.trash,
      danger: true,
      onSelect: choose('Delete'),
    }],
  },
];
```

```tsx example
import { useState } from 'react';

import type { MenuEntry } from 'picoui/react';
import { MenuButton } from 'picoui/react';

import { icons } from '../../icons.js';

function Example() {
  const [chosen, setChosen] = useState('nothing yet');

  const items: MenuEntry[] = [
    {
      label: 'Edit',
      icon: icons.edit,
      shortcut: 'E',
      onSelect: () => setChosen('Edit'),
    },
    {
      label: 'Duplicate',
      icon: icons.copy,
      shortcut: 'Ctrl D',
      onSelect: () => setChosen('Duplicate'),
    },
    {
      label: 'Organize',
      items: [
        { label: 'Archive', disabled: true },
        { label: 'Move to…', onSelect: () => setChosen('Move to…') },
      ],
    },
    {
      items: [{
        label: 'Delete',
        icon: icons.trash,
        danger: true,
        onSelect: () => setChosen('Delete'),
      }],
    },
  ];

  return (
    <>
      <MenuButton items={items}>Actions</MenuButton>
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

import type { MenuEntry } from 'picoui/vue';
import { MenuButton } from 'picoui/vue';

import { icons } from '../../icons.js';

const chosen = ref('nothing yet');

const items: MenuEntry[] = [
  {
    label: 'Edit',
    icon: icons.edit,
    shortcut: 'E',
    onSelect: () => (chosen.value = 'Edit'),
  },
  {
    label: 'Duplicate',
    icon: icons.copy,
    shortcut: 'Ctrl D',
    onSelect: () => (chosen.value = 'Duplicate'),
  },
  {
    label: 'Organize',
    items: [
      { label: 'Archive', disabled: true },
      { label: 'Move to…', onSelect: () => (chosen.value = 'Move to…') },
    ],
  },
  {
    items: [{
      label: 'Delete',
      icon: icons.trash,
      danger: true,
      onSelect: () => (chosen.value = 'Delete'),
    }],
  },
];
</script>

<template>
  <MenuButton :items="items">Actions</MenuButton>
  <p>Chosen: <output>{{ chosen }}</output></p>
</template>
```

## Description and content

A `description` is a second line under the label. For another look, `content` shows the app's own in place of both: a
function that makes a DOM node, in React an element, in Vue a node of Vue's. It is in the app's DOM, so the app's CSS
reaches it. The `label` is always needed: it is what a screen reader reads.

```html example
<style>
  .app-mail {
    color: light-dark(#6d28d9, #c4b5fd);
  }
</style>
<ui-menu-button>Assign to</ui-menu-button>
<p>Chosen: <output>nobody yet</output></p>
```

```ts example
import 'picoui/menu-button';

import { icons } from '../../icons.js';

const output = document.querySelector('output')!;

const choose = (text: string) => () => {
  output.textContent = text;
};

function userLine(name: string, email: string) {
  const line = document.createElement('span');
  const mail = document.createElement('b');

  mail.className = 'app-mail';
  mail.textContent = email;
  line.append(`${name} `, mail);

  return line;
}

document.querySelector('ui-menu-button')!.items = [
  {
    label: 'Ada Abel',
    description: 'ada@example.com',
    icon: icons.user,
    onSelect: choose('Ada'),
  },
  {
    label: 'Ben Hahn',
    description: 'ben@example.com',
    icon: icons.user,
    onSelect: choose('Ben'),
  },
  {
    items: [{
      label: 'Clara Conrad',
      description: 'clara@example.com',
      content: () => userLine('Clara Conrad', 'clara@example.com'),
      icon: icons.user,
      onSelect: choose('Clara'),
    }],
  },
];
```

```tsx example
import { useState } from 'react';

import type { MenuEntry } from 'picoui/react';
import { MenuButton } from 'picoui/react';

import { icons } from '../../icons.js';

function UserLine({ name, email }: { name: string; email: string }) {
  return (
    <span>
      {name} <b className="app-mail">{email}</b>
    </span>
  );
}

function Example() {
  const [chosen, setChosen] = useState('nobody yet');

  const items: MenuEntry[] = [
    {
      label: 'Ada Abel',
      description: 'ada@example.com',
      icon: icons.user,
      onSelect: () => setChosen('Ada'),
    },
    {
      label: 'Ben Hahn',
      description: 'ben@example.com',
      icon: icons.user,
      onSelect: () => setChosen('Ben'),
    },
    {
      items: [{
        label: 'Clara Conrad',
        description: 'clara@example.com',
        content: <UserLine name="Clara Conrad" email="clara@example.com" />,
        icon: icons.user,
        onSelect: () => setChosen('Clara'),
      }],
    },
  ];

  return (
    <>
      <style>{'.app-mail { color: light-dark(#6d28d9, #c4b5fd); }'}</style>
      <MenuButton items={items}>Assign to</MenuButton>
      <p>Chosen: {chosen}</p>
    </>
  );
}
```

```vue example user-line.vue
<script setup lang="ts">
defineProps<{ name: string; email: string }>();
</script>

<template>
  <span>{{ name }} <b class="app-mail">{{ email }}</b></span>
</template>

<style scoped>
.app-mail {
  color: light-dark(#6d28d9, #c4b5fd);
}
</style>
```

```vue example
<script setup lang="ts">
import { h, ref } from 'vue';

import type { MenuEntry } from 'picoui/vue';
import { MenuButton } from 'picoui/vue';

import { icons } from '../../icons.js';
import UserLine from './user-line.vue';

const chosen = ref('nobody yet');

const choose = (text: string) => () => {
  chosen.value = text;
};

const items: MenuEntry[] = [
  {
    label: 'Ada Abel',
    description: 'ada@example.com',
    icon: icons.user,
    onSelect: choose('Ada'),
  },
  {
    label: 'Ben Hahn',
    description: 'ben@example.com',
    icon: icons.user,
    onSelect: choose('Ben'),
  },
  {
    items: [{
      label: 'Clara Conrad',
      description: 'clara@example.com',
      content: h(UserLine, {
        name: 'Clara Conrad',
        email: 'clara@example.com',
      }),
      icon: icons.user,
      onSelect: choose('Clara'),
    }],
  },
];
</script>

<template>
  <MenuButton :items="items">Assign to</MenuButton>
  <p>Chosen: {{ chosen }}</p>
</template>
```

## The button

`variant` and `size` are those of the plain button. The `placement` says where the menu opens; it flips where
there is no room.

```html example
<ui-menu-button variant="primary">Primary</ui-menu-button>
<ui-menu-button size="small">Small</ui-menu-button>
<ui-menu-button variant="subtle" placement="bottom-end">At the end</ui-menu-button>
<ui-menu-button disabled>Disabled</ui-menu-button>
```

```ts example
import 'picoui/menu-button';

for (const button of document.querySelectorAll('ui-menu-button')) {
  button.items = [
    { label: 'Settings' },
    { label: 'Keyboard shortcuts' },
    { label: 'About' },
  ];
}
```

```tsx example
import type { MenuEntry } from 'picoui/react';
import { MenuButton } from 'picoui/react';

const items: MenuEntry[] = [
  { label: 'Settings' },
  { label: 'Keyboard shortcuts' },
  { label: 'About' },
];

function Example() {
  return (
    <>
      <MenuButton items={items} variant="primary">Primary</MenuButton>{' '}
      <MenuButton items={items} size="small">Small</MenuButton>{' '}
      <MenuButton items={items} variant="subtle" placement="bottom-end">At the end</MenuButton>{' '}
      <MenuButton items={items} disabled>Disabled</MenuButton>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import type { MenuEntry } from 'picoui/vue';
import { MenuButton } from 'picoui/vue';

const items: MenuEntry[] = [
  { label: 'Settings' },
  { label: 'Keyboard shortcuts' },
  { label: 'About' },
];
</script>

<template>
  <div class="app-buttons">
    <MenuButton :items="items" variant="primary">Primary</MenuButton>
    <MenuButton :items="items" size="small">Small</MenuButton>
    <MenuButton :items="items" variant="subtle" placement="bottom-end">At the end</MenuButton>
    <MenuButton :items="items" disabled>Disabled</MenuButton>
  </div>
</template>
```

## Icon only

`chevronless` leaves out the chevron, e.g. for a ⋯ at the end of a row. The `aria-label` names the button.

```html example
<ui-menu-button chevronless variant="subtle" aria-label="More actions">⋯</ui-menu-button>
```

```ts example
import 'picoui/menu-button';

document.querySelector('ui-menu-button')!.items = [
  { label: 'Rename' },
  { label: 'Delete', danger: true },
];
```

```tsx example
import type { MenuEntry } from 'picoui/react';
import { MenuButton } from 'picoui/react';

const items: MenuEntry[] = [
  { label: 'Rename' },
  { label: 'Delete', danger: true },
];

function Example() {
  return <MenuButton items={items} chevronless variant="subtle" aria-label="More actions">⋯</MenuButton>;
}
```

```vue example
<script setup lang="ts">
import type { MenuEntry } from 'picoui/vue';
import { MenuButton } from 'picoui/vue';

const items: MenuEntry[] = [
  { label: 'Rename' },
  { label: 'Delete', danger: true },
];
</script>

<template>
  <MenuButton :items="items" chevronless variant="subtle" aria-label="More actions">⋯</MenuButton>
</template>
```

## Checkbox and radio items

An item of the `kind` `checkbox` or `radio` keeps the menu open. What is `checked` belongs to the app: it gives the menu
new items after a choice.

```html example
<ui-menu-button>View</ui-menu-button>
```

```ts example
import 'picoui/menu-button';

const button = document.querySelector('ui-menu-button')!;

let grid = true;
let sort = 'Name';

function render() {
  button.items = [
    {
      label: 'Show',
      items: [
        {
          label: 'Grid',
          kind: 'checkbox',
          checked: grid,
          onSelect: () => {
            grid = !grid;
            render();
          },
        },
      ],
    },
    {
      label: 'Sort by',
      items: ['Name', 'Date', 'Size'].map((label) => ({
        label,
        kind: 'radio' as const,
        checked: sort === label,
        onSelect: () => {
          sort = label;
          render();
        },
      })),
    },
  ];
}

render();
```

```tsx example
import { useState } from 'react';

import type { MenuEntry } from 'picoui/react';
import { MenuButton } from 'picoui/react';

function Example() {
  const [grid, setGrid] = useState(true);
  const [sort, setSort] = useState('Name');

  const items: MenuEntry[] = [
    {
      label: 'Show',
      items: [{
        label: 'Grid',
        kind: 'checkbox',
        checked: grid,
        onSelect: () => setGrid(!grid),
      }],
    },
    {
      label: 'Sort by',
      items: ['Name', 'Date', 'Size'].map((label) => ({
        label,
        kind: 'radio',
        checked: sort === label,
        onSelect: () => setSort(label),
      })),
    },
  ];

  return <MenuButton items={items}>View</MenuButton>;
}
```

```vue example
<script setup lang="ts">
import { computed, ref } from 'vue';

import type { MenuEntry } from 'picoui/vue';
import { MenuButton } from 'picoui/vue';

const grid = ref(true);
const sort = ref('Name');

const items = computed<MenuEntry[]>(() => [
  {
    label: 'Show',
    items: [{
      label: 'Grid',
      kind: 'checkbox',
      checked: grid.value,
      onSelect: () => (grid.value = !grid.value),
    }],
  },
  {
    label: 'Sort by',
    items: ['Name', 'Date', 'Size'].map((label) => ({
      label,
      kind: 'radio',
      checked: sort.value === label,
      onSelect: () => (sort.value = label),
    })),
  },
]);
</script>

<template>
  <MenuButton :items="items">View</MenuButton>
</template>
```

## Submenus

An item with a `submenu` opens it, by a click or with →. The `detail` is a muted text before the arrow, e.g. the current
choice. Submenus can be nested.

```html example
<ui-menu-button>Share</ui-menu-button>
<p>Chosen: <output>nothing yet</output></p>
```

```ts example
import 'picoui/menu-button';

const output = document.querySelector('output')!;

const choose = (text: string) => () => {
  output.value = text;
};

document.querySelector('ui-menu-button')!.items = [
  { label: 'Copy link', onSelect: choose('Copy link') },
  {
    label: 'Export as',
    detail: 'PDF',
    submenu: [
      { label: 'PDF', onSelect: choose('PDF') },
      {
        label: 'Spreadsheet',
        submenu: [
          { label: 'Excel', onSelect: choose('Excel') },
          { label: 'CSV', onSelect: choose('CSV') },
        ],
      },
    ],
  },
];
```

```tsx example
import { useState } from 'react';

import type { MenuEntry } from 'picoui/react';
import { MenuButton } from 'picoui/react';

function Example() {
  const [chosen, setChosen] = useState('nothing yet');

  const items: MenuEntry[] = [
    { label: 'Copy link', onSelect: () => setChosen('Copy link') },
    {
      label: 'Export as',
      detail: 'PDF',
      submenu: [
        { label: 'PDF', onSelect: () => setChosen('PDF') },
        {
          label: 'Spreadsheet',
          submenu: [
            { label: 'Excel', onSelect: () => setChosen('Excel') },
            { label: 'CSV', onSelect: () => setChosen('CSV') },
          ],
        },
      ],
    },
  ];

  return (
    <>
      <MenuButton items={items}>Share</MenuButton>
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

import type { MenuEntry } from 'picoui/vue';
import { MenuButton } from 'picoui/vue';

const chosen = ref('nothing yet');

const items: MenuEntry[] = [
  { label: 'Copy link', onSelect: () => (chosen.value = 'Copy link') },
  {
    label: 'Export as',
    detail: 'PDF',
    submenu: [
      { label: 'PDF', onSelect: () => (chosen.value = 'PDF') },
      {
        label: 'Spreadsheet',
        submenu: [
          { label: 'Excel', onSelect: () => (chosen.value = 'Excel') },
          { label: 'CSV', onSelect: () => (chosen.value = 'CSV') },
        ],
      },
    ],
  },
];
</script>

<template>
  <MenuButton :items="items">Share</MenuButton>
  <p>Chosen: <output>{{ chosen }}</output></p>
</template>
```

## Item menus

An item can do something itself and also have a `menu` of its own: the ⋯ at its end, → or Shift+F10 opens it.

```html example
<ui-menu-button>Apps</ui-menu-button>
<p>Chosen: <output>nothing yet</output></p>
```

```ts example
import 'picoui/menu-button';

const output = document.querySelector('output')!;

const choose = (text: string) => () => {
  output.value = text;
};

document.querySelector('ui-menu-button')!.items = ['Human Resources', 'Time Tracker'].map((app) => ({
  label: app,
  onSelect: choose(`Open ${app}`),
  menu: [
    {
      label: 'Open in a new tab',
      onSelect: choose(`Open ${app} in a new tab`),
    },
    { label: 'Pin', onSelect: choose(`Pin ${app}`) },
  ],
}));
```

```tsx example
import { useState } from 'react';

import type { MenuEntry } from 'picoui/react';
import { MenuButton } from 'picoui/react';

function Example() {
  const [chosen, setChosen] = useState('nothing yet');

  const items: MenuEntry[] = ['Human Resources', 'Time Tracker'].map((app) => ({
    label: app,
    onSelect: () => setChosen(`Open ${app}`),
    menu: [
      {
        label: 'Open in a new tab',
        onSelect: () => setChosen(`Open ${app} in a new tab`),
      },
      { label: 'Pin', onSelect: () => setChosen(`Pin ${app}`) },
    ],
  }));

  return (
    <>
      <MenuButton items={items}>Apps</MenuButton>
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

import type { MenuEntry } from 'picoui/vue';
import { MenuButton } from 'picoui/vue';

const chosen = ref('nothing yet');

const items: MenuEntry[] = ['Human Resources', 'Time Tracker'].map((app) => ({
  label: app,
  onSelect: () => (chosen.value = `Open ${app}`),
  menu: [
    {
      label: 'Open in a new tab',
      onSelect: () => (chosen.value = `Open ${app} in a new tab`),
    },
    { label: 'Pin', onSelect: () => (chosen.value = `Pin ${app}`) },
  ],
}));
</script>

<template>
  <MenuButton :items="items">Apps</MenuButton>
  <p>Chosen: <output>{{ chosen }}</output></p>
</template>
```

## Context menu

The context menu wraps its area. A right click opens it at the pointer, the context menu key or Shift+F10 at the focused
element.

```html example
<ui-context-menu>
  <div class="app-area" tabindex="0">Right click here</div>
</ui-context-menu>
<p>Chosen: <output>nothing yet</output></p>
```

```ts example
import 'picoui/context-menu';

const output = document.querySelector('output')!;

const choose = (text: string) => () => {
  output.value = text;
};

document.querySelector('ui-context-menu')!.items = [
  {
    label: 'Cut',
    shortcut: 'Ctrl X',
    onSelect: choose('Cut'),
  },
  {
    label: 'Copy',
    shortcut: 'Ctrl C',
    onSelect: choose('Copy'),
  },
  {
    label: 'Paste',
    shortcut: 'Ctrl V',
    disabled: true,
  },
];
```

```tsx example
import { useState } from 'react';

import type { MenuEntry } from 'picoui/react';
import { ContextMenu } from 'picoui/react';

function Example() {
  const [chosen, setChosen] = useState('nothing yet');

  const items: MenuEntry[] = [
    {
      label: 'Cut',
      shortcut: 'Ctrl X',
      onSelect: () => setChosen('Cut'),
    },
    {
      label: 'Copy',
      shortcut: 'Ctrl C',
      onSelect: () => setChosen('Copy'),
    },
    {
      label: 'Paste',
      shortcut: 'Ctrl V',
      disabled: true,
    },
  ];

  return (
    <>
      <ContextMenu items={items}>
        <div className="app-area" tabIndex={0}>Right click here</div>
      </ContextMenu>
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

import type { MenuEntry } from 'picoui/vue';
import { ContextMenu } from 'picoui/vue';

const chosen = ref('nothing yet');

const items: MenuEntry[] = [
  {
    label: 'Cut',
    shortcut: 'Ctrl X',
    onSelect: () => (chosen.value = 'Cut'),
  },
  {
    label: 'Copy',
    shortcut: 'Ctrl C',
    onSelect: () => (chosen.value = 'Copy'),
  },
  {
    label: 'Paste',
    shortcut: 'Ctrl V',
    disabled: true,
  },
];
</script>

<template>
  <ContextMenu :items="items">
    <div class="app-area" tabindex="0">Right click here</div>
  </ContextMenu>
  <p>Chosen: <output>{{ chosen }}</output></p>
</template>
```

## Own rendering

`createMenu()` is the behavior without a look: it opens and places the popup, has the keyboard and the focus, and says
which item is highlighted. The popup, its items and their look are the app's.

```html example only
<button type="button">Share</button>
<div class="app-menu">
  <div role="menuitem">Copy link</div>
  <div role="menuitem">Send by email</div>
  <div role="menuitem">Print</div>
</div>
<p>Chosen: <output>nothing yet</output></p>
```

```ts example
import { createMenu } from 'picoui';

const output = document.querySelector('output')!;
const items = [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];

const menu = createMenu({
  triggerElement: document.querySelector('button')!,
  popupContainer: document.querySelector<HTMLElement>('.app-menu')!,
  items,
  getLabel: (item) => item.textContent,
  onSelect: (item) => {
    output.value = item.textContent;
  },
  render: (state) => {
    items.forEach((item, index) => {
      item.id = state.itemId(index);
      item.toggleAttribute('data-active', index === state.activeIndex);
    });
  },
});

items.forEach((item, index) => {
  item.addEventListener('pointermove', () => menu.highlight(index));
  item.addEventListener('click', () => menu.select(index));
});
```
