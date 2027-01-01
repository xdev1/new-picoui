# Top bar

The navigation of an app as one dark line over its content: the brand, the entries, the actions and the user. It takes
the items of the nav tree.

## Navigation

The items without a `group` are entries of the line. A click fires `navigate` (React: `onNavigate`, Vue: `@navigate`); the app's router
takes it and sets the `active` item.

A line of up to four entries, none of them with a menu, shows their icons; any other only the labels.

```html example
<ui-top-bar headline="Back Office" active="home"></ui-top-bar>
```

```ts example
import 'picoui/top-bar';

import { icons } from '../../icons.js';

const bar = document.querySelector('ui-top-bar')!;

bar.items = [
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

bar.addEventListener('navigate', (event) => {
  event.preventDefault();
  bar.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import type { NavTreeItem } from 'picoui/react';
import { TopBar } from 'picoui/react';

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

  return <TopBar headline="Back Office" items={items} active={active} onNavigate={setActive} />;
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { NavTreeItem } from 'picoui/vue';
import { TopBar } from 'picoui/vue';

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
  <TopBar headline="Back Office" :items="items" :active="active" @navigate="(id) => (active = id)" />
</template>
```

## Groups

Each group is one entry, whose menu has the group's folders at its start and the chosen one's items beside them, with
their `description`. `groups` and `folders` give them their icons.

```html example
<ui-top-bar headline="Back Office" active="roles"></ui-top-bar>
```

```ts example
import 'picoui/top-bar';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const bar = document.querySelector('ui-top-bar')!;

bar.items = navItems;
bar.folders = navFolders;
bar.groups = navGroups;

bar.addEventListener('navigate', (event) => {
  event.preventDefault();
  bar.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import { TopBar } from 'picoui/react';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

function Example() {
  const [active, setActive] = useState('roles');

  return (
    <TopBar
      headline="Back Office"
      items={navItems}
      folders={navFolders}
      groups={navGroups}
      active={active}
      onNavigate={setActive}
    />
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { TopBar } from 'picoui/vue';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const active = ref('roles');
</script>

<template>
  <TopBar
    headline="Back Office"
    :items="navItems"
    :folders="navFolders"
    :groups="navGroups"
    :active="active"
    @navigate="(id) => (active = id)"
  />
</template>
```

## Sections of folders

A folder's `section` puts it below a heading, after the folders without one.

```html example
<ui-top-bar headline="Back Office" active="users"></ui-top-bar>
```

```ts example
import type { NavTreeFolder, NavTreeItem } from 'picoui';
import 'picoui/top-bar';

const items: NavTreeItem[] = [
  {
    id: 'users',
    label: 'Users',
    href: '/users',
    group: 'Administration',
    folder: 'Access',
  },
  {
    id: 'storages',
    label: 'Storages',
    href: '/storages',
    group: 'Administration',
    folder: 'Files',
  },
  {
    id: 'invoices',
    label: 'Invoices',
    href: '/invoices',
    group: 'Administration',
    folder: 'Accounting',
  },
];

const folders: NavTreeFolder[] = [
  {
    name: 'Accounting',
    group: 'Administration',
    section: 'Add-ons',
  },
];

const bar = document.querySelector('ui-top-bar')!;

bar.items = items;
bar.folders = folders;

bar.addEventListener('navigate', (event) => {
  event.preventDefault();
  bar.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import type { NavTreeFolder, NavTreeItem } from 'picoui/react';
import { TopBar } from 'picoui/react';

const items: NavTreeItem[] = [
  {
    id: 'users',
    label: 'Users',
    href: '/users',
    group: 'Administration',
    folder: 'Access',
  },
  {
    id: 'storages',
    label: 'Storages',
    href: '/storages',
    group: 'Administration',
    folder: 'Files',
  },
  {
    id: 'invoices',
    label: 'Invoices',
    href: '/invoices',
    group: 'Administration',
    folder: 'Accounting',
  },
];

const folders: NavTreeFolder[] = [
  {
    name: 'Accounting',
    group: 'Administration',
    section: 'Add-ons',
  },
];

function Example() {
  const [active, setActive] = useState('users');

  return <TopBar headline="Back Office" items={items} folders={folders} active={active} onNavigate={setActive} />;
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { NavTreeFolder, NavTreeItem } from 'picoui/vue';
import { TopBar } from 'picoui/vue';

const items: NavTreeItem[] = [
  {
    id: 'users',
    label: 'Users',
    href: '/users',
    group: 'Administration',
    folder: 'Access',
  },
  {
    id: 'storages',
    label: 'Storages',
    href: '/storages',
    group: 'Administration',
    folder: 'Files',
  },
  {
    id: 'invoices',
    label: 'Invoices',
    href: '/invoices',
    group: 'Administration',
    folder: 'Accounting',
  },
];

const folders: NavTreeFolder[] = [
  {
    name: 'Accounting',
    group: 'Administration',
    section: 'Add-ons',
  },
];

const active = ref('users');
</script>

<template>
  <TopBar headline="Back Office" :items="items" :folders="folders" :active="active" @navigate="(id) => (active = id)" />
</template>
```

## Brand

The app's name is the `headline`, with a muted `subheadline` beside it. The slot `logo` replaces the default logo. With a
`start-href` the brand is a button, which fires `navigate` with an empty id.

```html example
<ui-top-bar headline="Back Office" subheadline="Acme Corporate" start-href="/">
  <svg slot="logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M8 15.5l4-7.5l4 7.5" />
  </svg>
</ui-top-bar>
<p>Clicks on the brand: <output>0</output></p>
```

```ts example
import 'picoui/top-bar';

const output = document.querySelector('output')!;

document.querySelector('ui-top-bar')!.addEventListener('navigate', (event) => {
  event.preventDefault();
  output.value = String(Number(output.value) + 1);
});
```

```tsx example
import { useState } from 'react';

import { TopBar } from 'picoui/react';

function Example() {
  const [clicks, setClicks] = useState(0);

  return (
    <>
      <TopBar
        headline="Back Office"
        subheadline="Acme Corporate"
        startHref="/"
        onNavigate={() => setClicks(clicks + 1)}
        logo={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M8 15.5l4-7.5l4 7.5" />
          </svg>
        }
      />
      <p>
        Clicks on the brand: <output>{clicks}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { TopBar } from 'picoui/vue';

const clicks = ref(0);
</script>

<template>
  <TopBar headline="Back Office" subheadline="Acme Corporate" start-href="/" @navigate="clicks++">
    <template #logo>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M8 15.5l4-7.5l4 7.5" />
      </svg>
    </template>
  </TopBar>
  <p>Clicks on the brand: <output>{{ clicks }}</output></p>
</template>
```

## Actions and user

The `actions` are icon buttons at the end of the line: with a `menu`, or with `onSelect`. The `user` is an avatar with
the initials, or with a picture (`avatar`); the `userMenu` opens from it. The slot `end` is the app's own, before them.

```html example
<ui-top-bar headline="Back Office">
  <ui-button slot="end" size="small">Feedback</ui-button>
</ui-top-bar>
<p>Chosen: <output>nothing yet</output></p>
```

```ts example
import 'picoui/button';
import 'picoui/top-bar';

import { icons } from '../../icons.js';

const bar = document.querySelector('ui-top-bar')!;
const output = document.querySelector('output')!;

const choose = (text: string) => () => {
  output.value = text;
};

bar.actions = [
  {
    id: 'notifications',
    label: 'Notifications',
    icon: icons.bell,
    onSelect: choose('Notifications'),
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: icons.settings,
    menu: [
      { label: 'Preferences', onSelect: choose('Preferences') },
      { label: 'About', onSelect: choose('About') },
    ],
  },
];

bar.user = { name: 'Anna Schmidt', detail: 'Administrator' };

bar.userMenu = [
  {
    label: 'Profile',
    icon: icons.user,
    onSelect: choose('Profile'),
  },
  {
    items: [{
      label: 'Sign out',
      icon: icons.logout,
      onSelect: choose('Sign out'),
    }],
  },
];
```

```tsx example
import { useState } from 'react';

import type { MenuEntry, TopBarAction } from 'picoui/react';
import { Button, TopBar } from 'picoui/react';

import { icons } from '../../icons.js';

function Example() {
  const [chosen, setChosen] = useState('nothing yet');

  const actions: TopBarAction[] = [
    {
      id: 'notifications',
      label: 'Notifications',
      icon: icons.bell,
      onSelect: () => setChosen('Notifications'),
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: icons.settings,
      menu: [
        { label: 'Preferences', onSelect: () => setChosen('Preferences') },
        { label: 'About', onSelect: () => setChosen('About') },
      ],
    },
  ];

  const userMenu: MenuEntry[] = [
    {
      label: 'Profile',
      icon: icons.user,
      onSelect: () => setChosen('Profile'),
    },
    {
      items: [{
        label: 'Sign out',
        icon: icons.logout,
        onSelect: () => setChosen('Sign out'),
      }],
    },
  ];

  return (
    <>
      <TopBar
        headline="Back Office"
        actions={actions}
        user={{ name: 'Anna Schmidt', detail: 'Administrator' }}
        userMenu={userMenu}
        endContent={<Button size="small">Feedback</Button>}
      />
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

import type { MenuEntry, TopBarAction } from 'picoui/vue';
import { Button, TopBar } from 'picoui/vue';

import { icons } from '../../icons.js';

const chosen = ref('nothing yet');

const actions: TopBarAction[] = [
  {
    id: 'notifications',
    label: 'Notifications',
    icon: icons.bell,
    onSelect: () => (chosen.value = 'Notifications'),
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: icons.settings,
    menu: [
      { label: 'Preferences', onSelect: () => (chosen.value = 'Preferences') },
      { label: 'About', onSelect: () => (chosen.value = 'About') },
    ],
  },
];

const userMenu: MenuEntry[] = [
  {
    label: 'Profile',
    icon: icons.user,
    onSelect: () => (chosen.value = 'Profile'),
  },
  {
    items: [{
      label: 'Sign out',
      icon: icons.logout,
      onSelect: () => (chosen.value = 'Sign out'),
    }],
  },
];
</script>

<template>
  <TopBar
    headline="Back Office"
    :actions="actions"
    :user="{ name: 'Anna Schmidt', detail: 'Administrator' }"
    :user-menu="userMenu"
  >
    <template #end><Button size="small">Feedback</Button></template>
  </TopBar>
  <p>Chosen: <output>{{ chosen }}</output></p>
</template>
```

## User menu

On top of the `userMenu` are the avatar, the name and the `detail`. The slot `user-menu-header` replaces them by content
of the app's, only to look at.

```html example
<ui-top-bar headline="Back Office">
  <ui-stack slot="user-menu-header" gap="small" style="width: 14rem">
    <ui-text>Anna Schmidt</ui-text>
    <ui-meter label="Storage" value="64" value-text="6.4 of 10 GB"></ui-meter>
  </ui-stack>
</ui-top-bar>
```

```ts example
import 'picoui/meter';
import 'picoui/stack';
import 'picoui/text';
import 'picoui/top-bar';

const bar = document.querySelector('ui-top-bar')!;

bar.user = { name: 'Anna Schmidt' };
bar.userMenu = [{ label: 'Profile' }, { label: 'Sign out' }];
```

```tsx example
import { Meter, Stack, Text, TopBar } from 'picoui/react';

<TopBar
  headline="Back Office"
  user={{ name: 'Anna Schmidt' }}
  userMenu={[{ label: 'Profile' }, { label: 'Sign out' }]}
  userMenuHeader={
    <Stack gap="small" style={{ width: '14rem' }}>
      <Text>Anna Schmidt</Text>
      <Meter label="Storage" value={64} valueText="6.4 of 10 GB" />
    </Stack>
  }
/>;
```

```vue example
<script setup lang="ts">
import { Meter, Stack, Text, TopBar } from 'picoui/vue';
</script>

<template>
  <TopBar
    headline="Back Office"
    :user="{ name: 'Anna Schmidt' }"
    :user-menu="[{ label: 'Profile' }, { label: 'Sign out' }]"
  >
    <template #user-menu-header>
      <Stack gap="small" style="width: 14rem">
        <Text>Anna Schmidt</Text>
        <Meter label="Storage" :value="64" value-text="6.4 of 10 GB" />
      </Stack>
    </template>
  </TopBar>
</template>
```

## Narrow

The entries that do not fit go into the menu "More".

```html example
<div style="width: 30rem">
  <ui-top-bar headline="Back Office" active="home"></ui-top-bar>
</div>
```

```ts example
import 'picoui/top-bar';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const bar = document.querySelector('ui-top-bar')!;

bar.items = navItems;
bar.folders = navFolders;
bar.groups = navGroups;

bar.addEventListener('navigate', (event) => {
  event.preventDefault();
  bar.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import { TopBar } from 'picoui/react';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

function Example() {
  const [active, setActive] = useState('home');

  return (
    <div style={{ width: '30rem' }}>
      <TopBar
        headline="Back Office"
        items={navItems}
        folders={navFolders}
        groups={navGroups}
        active={active}
        onNavigate={setActive}
      />
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { TopBar } from 'picoui/vue';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const active = ref('home');
</script>

<template>
  <div style="width: 30rem">
    <TopBar
      headline="Back Office"
      :items="navItems"
      :folders="navFolders"
      :groups="navGroups"
      :active="active"
      @navigate="(id) => (active = id)"
    />
  </div>
</template>
```

## In another language

Its own texts, e.g. the name of a group's items without a folder, are in the language of the app root; the labels are
the app's. `germanI18n` is the app's `I18nAdapter`, here with the messages of `picoui/locales/de.json`.

```html example
<ui-app-root>
  <ui-top-bar headline="Back Office" active="employees"></ui-top-bar>
</ui-app-root>
```

```ts example
import 'picoui/app-root';
import 'picoui/top-bar';

import { germanI18n } from '../../i18n.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;

const bar = document.querySelector('ui-top-bar')!;

bar.items = [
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

bar.addEventListener('navigate', (event) => {
  event.preventDefault();
  bar.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import type { NavTreeItem } from 'picoui/react';
import { AppRoot, TopBar } from 'picoui/react';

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
  const [active, setActive] = useState('employees');

  return (
    <AppRoot i18n={germanI18n}>
      <TopBar headline="Back Office" items={items} active={active} onNavigate={setActive} />
    </AppRoot>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { NavTreeItem } from 'picoui/vue';
import { AppRoot, TopBar } from 'picoui/vue';

import { germanI18n } from '../../i18n.js';

const active = ref('employees');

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
    <TopBar headline="Back Office" :items="items" :active="active" @navigate="(id) => (active = id)" />
  </AppRoot>
</template>
```
