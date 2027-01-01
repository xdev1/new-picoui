# Cockpit

The frame of an app: its navigation, and the app's content beside it. It fills its container, whose height the app gives,
and only the content scrolls. The frame around this explorer is a cockpit too.

## Top navigation

The navigation is a top bar over the content, from the items of the nav tree. A click fires `navigate` (React:
`onNavigate`, Vue: `@navigate`); the app's router takes it, sets the `active` item and shows its page.

```html example
<div class="app-window">
  <ui-cockpit headline="Back Office" subheadline="Acme Corporate" active="home">
    <main class="app-page">Home</main>
  </ui-cockpit>
</div>
```

```ts example
import 'picoui/cockpit';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const cockpit = document.querySelector('ui-cockpit')!;
const page = document.querySelector('main')!;

cockpit.items = navItems;
cockpit.folders = navFolders;
cockpit.groups = navGroups;

cockpit.addEventListener('navigate', (event) => {
  event.preventDefault();
  cockpit.active = event.detail.id;
  page.textContent = navItems.find((item) => item.id === event.detail.id)?.label ?? '';
});
```

```tsx example
import { useState } from 'react';

import { Cockpit } from 'picoui/react';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

function Example() {
  const [active, setActive] = useState('home');

  return (
    <div className="app-window">
      <Cockpit
        headline="Back Office"
        subheadline="Acme Corporate"
        items={navItems}
        folders={navFolders}
        groups={navGroups}
        active={active}
        onNavigate={setActive}
      >
        <main className="app-page">{navItems.find((item) => item.id === active)?.label}</main>
      </Cockpit>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Cockpit } from 'picoui/vue';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const active = ref('home');
</script>

<template>
  <div class="app-window">
    <Cockpit
      headline="Back Office"
      subheadline="Acme Corporate"
      :items="navItems"
      :folders="navFolders"
      :groups="navGroups"
      :active="active"
      @navigate="(id) => (active = id)"
    >
      <main class="app-page">{{ navItems.find((item) => item.id === active)?.label }}</main>
    </Cockpit>
  </div>
</template>
```

## Sidebar

`nav="side"` is the same navigation as a sidebar with a nav tree.

```html example
<div class="app-window">
  <ui-cockpit nav="side" headline="Back Office" subheadline="Acme Corporate" active="home">
    <main class="app-page">Home</main>
  </ui-cockpit>
</div>
```

```ts example
import 'picoui/cockpit';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const cockpit = document.querySelector('ui-cockpit')!;
const page = document.querySelector('main')!;

cockpit.items = navItems;
cockpit.folders = navFolders;
cockpit.groups = navGroups;

cockpit.addEventListener('navigate', (event) => {
  event.preventDefault();
  cockpit.active = event.detail.id;
  page.textContent = navItems.find((item) => item.id === event.detail.id)?.label ?? '';
});
```

```tsx example
import { useState } from 'react';

import { Cockpit } from 'picoui/react';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

function Example() {
  const [active, setActive] = useState('home');

  return (
    <div className="app-window">
      <Cockpit
        nav="side"
        headline="Back Office"
        subheadline="Acme Corporate"
        items={navItems}
        folders={navFolders}
        groups={navGroups}
        active={active}
        onNavigate={setActive}
      >
        <main className="app-page">{navItems.find((item) => item.id === active)?.label}</main>
      </Cockpit>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Cockpit } from 'picoui/vue';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const active = ref('home');
</script>

<template>
  <div class="app-window">
    <Cockpit
      nav="side"
      headline="Back Office"
      subheadline="Acme Corporate"
      :items="navItems"
      :folders="navFolders"
      :groups="navGroups"
      :active="active"
      @navigate="(id) => (active = id)"
    >
      <main class="app-page">{{ navItems.find((item) => item.id === active)?.label }}</main>
    </Cockpit>
  </div>
</template>
```

## Narrow

Narrower than 720 pixels, the navigation is a drawer, whatever `nav` says. What is `pinned` (a group, an action, the
user) stays in the head line.

```html example
<div class="app-window" style="width: 24rem">
  <ui-cockpit headline="Back Office" subheadline="Acme Corporate" active="home">
    <main class="app-page">Home</main>
  </ui-cockpit>
</div>
```

```ts example
import 'picoui/cockpit';

import { icons } from '../../icons.js';
import { navFolders, navItems } from '../nav-tree/data.js';

const cockpit = document.querySelector('ui-cockpit')!;
const page = document.querySelector('main')!;

cockpit.items = navItems;
cockpit.folders = navFolders;
cockpit.groups = [{
  name: 'Administration',
  icon: icons.settings,
  pinned: true,
}];
cockpit.user = { name: 'Anna Schmidt', pinned: true };

cockpit.addEventListener('navigate', (event) => {
  event.preventDefault();
  cockpit.active = event.detail.id;
  page.textContent = navItems.find((item) => item.id === event.detail.id)?.label ?? '';
});
```

```tsx example
import { useState } from 'react';

import type { NavTreeGroup } from 'picoui/react';
import { Cockpit } from 'picoui/react';

import { icons } from '../../icons.js';
import { navFolders, navItems } from '../nav-tree/data.js';

const groups: NavTreeGroup[] = [{
  name: 'Administration',
  icon: icons.settings,
  pinned: true,
}];

function Example() {
  const [active, setActive] = useState('home');

  return (
    <div className="app-window" style={{ width: '24rem' }}>
      <Cockpit
        headline="Back Office"
        subheadline="Acme Corporate"
        items={navItems}
        folders={navFolders}
        groups={groups}
        user={{ name: 'Anna Schmidt', pinned: true }}
        active={active}
        onNavigate={setActive}
      >
        <main className="app-page">{navItems.find((item) => item.id === active)?.label}</main>
      </Cockpit>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { NavTreeGroup } from 'picoui/vue';
import { Cockpit } from 'picoui/vue';

import { icons } from '../../icons.js';
import { navFolders, navItems } from '../nav-tree/data.js';

const active = ref('home');
const groups: NavTreeGroup[] = [{
  name: 'Administration',
  icon: icons.settings,
  pinned: true,
}];
</script>

<template>
  <div class="app-window" style="width: 24rem">
    <Cockpit
      headline="Back Office"
      subheadline="Acme Corporate"
      :items="navItems"
      :folders="navFolders"
      :groups="groups"
      :user="{ name: 'Anna Schmidt', pinned: true }"
      :active="active"
      @navigate="(id) => (active = id)"
    >
      <main class="app-page">{{ navItems.find((item) => item.id === active)?.label }}</main>
    </Cockpit>
  </div>
</template>
```

## Start page

With `start-page`, the cockpit shows the items as cards with a filter while none is active. The navigation's first
entry, "Home", leads back to it: it fires `navigate` with an empty id.

```html example
<div class="app-window">
  <ui-cockpit headline="Back Office" subheadline="Acme Corporate" start-page>
    <main class="app-page"></main>
  </ui-cockpit>
</div>
```

```ts example
import 'picoui/cockpit';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const cockpit = document.querySelector('ui-cockpit')!;
const page = document.querySelector('main')!;

cockpit.items = navItems;
cockpit.folders = navFolders;
cockpit.groups = navGroups;

cockpit.addEventListener('navigate', (event) => {
  event.preventDefault();
  cockpit.active = event.detail.id;
  page.textContent = navItems.find((item) => item.id === event.detail.id)?.label ?? '';
});
```

```tsx example
import { useState } from 'react';

import { Cockpit } from 'picoui/react';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

function Example() {
  const [active, setActive] = useState('');

  return (
    <div className="app-window">
      <Cockpit
        headline="Back Office"
        subheadline="Acme Corporate"
        startPage
        items={navItems}
        folders={navFolders}
        groups={navGroups}
        active={active}
        onNavigate={setActive}
      >
        <main className="app-page">{navItems.find((item) => item.id === active)?.label}</main>
      </Cockpit>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Cockpit } from 'picoui/vue';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const active = ref('');
</script>

<template>
  <div class="app-window">
    <Cockpit
      headline="Back Office"
      subheadline="Acme Corporate"
      start-page
      :items="navItems"
      :folders="navFolders"
      :groups="navGroups"
      :active="active"
      @navigate="(id) => (active = id)"
    >
      <main class="app-page">{{ navItems.find((item) => item.id === active)?.label }}</main>
    </Cockpit>
  </div>
</template>
```

## Own start page

The start page may be the app's own, in place of the cards: here a welcome with a button. "Home" leads back to it
as well.

```html example
<div class="app-window">
  <ui-cockpit headline="Back Office" subheadline="Acme Corporate" start-page>
    <ui-status-view slot="start-page" heading="Welcome back" message="Three files wait for your approval." action-label="Open the file center"></ui-status-view>
    <main class="app-page"></main>
  </ui-cockpit>
</div>
```

```ts example
import 'picoui/cockpit';
import 'picoui/status-view';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const cockpit = document.querySelector('ui-cockpit')!;
const page = document.querySelector('main')!;

const show = (id: string) => {
  cockpit.active = id;
  page.textContent = navItems.find((item) => item.id === id)?.label ?? '';
};

cockpit.items = navItems;
cockpit.folders = navFolders;
cockpit.groups = navGroups;

cockpit.addEventListener('navigate', (event) => {
  event.preventDefault();
  show(event.detail.id);
});

document.querySelector('ui-status-view')!.addEventListener('action', () => show('files'));
```

```tsx example
import { useState } from 'react';

import { Cockpit, StatusView } from 'picoui/react';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

function Example() {
  const [active, setActive] = useState('');

  return (
    <div className="app-window">
      <Cockpit
        headline="Back Office"
        subheadline="Acme Corporate"
        startPage={
          <StatusView
            heading="Welcome back"
            message="Three files wait for your approval."
            actionLabel="Open the file center"
            onAction={() => setActive('files')}
          />
        }
        items={navItems}
        folders={navFolders}
        groups={navGroups}
        active={active}
        onNavigate={setActive}
      >
        <main className="app-page">{navItems.find((item) => item.id === active)?.label}</main>
      </Cockpit>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Cockpit, StatusView } from 'picoui/vue';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const active = ref('');
</script>

<template>
  <div class="app-window">
    <Cockpit
      headline="Back Office"
      subheadline="Acme Corporate"
      start-page
      :items="navItems"
      :folders="navFolders"
      :groups="navGroups"
      :active="active"
      @navigate="(id) => (active = id)"
    >
      <template #start-page>
        <StatusView
          heading="Welcome back"
          message="Three files wait for your approval."
          action-label="Open the file center"
          @action="active = 'files'"
        />
      </template>
      <main class="app-page">{{ navItems.find((item) => item.id === active)?.label }}</main>
    </Cockpit>
  </div>
</template>
```

## Start entry

The navigation's first entry leads to the start page. Its name and its icon may be the app's own: here "Dashboard",
with the sidebar, where every entry shows its icon.

```html example
<div class="app-window">
  <ui-cockpit headline="Back Office" subheadline="Acme Corporate" nav="side" start-page start-label="Dashboard">
    <main class="app-page"></main>
  </ui-cockpit>
</div>
```

```ts example
import 'picoui/cockpit';

import { icons } from '../../icons.js';
import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const cockpit = document.querySelector('ui-cockpit')!;
const page = document.querySelector('main')!;

cockpit.startIcon = icons.board;
cockpit.items = navItems;
cockpit.folders = navFolders;
cockpit.groups = navGroups;

cockpit.addEventListener('navigate', (event) => {
  event.preventDefault();
  cockpit.active = event.detail.id;
  page.textContent = navItems.find((item) => item.id === event.detail.id)?.label ?? '';
});
```

```tsx example
import { useState } from 'react';

import { Cockpit } from 'picoui/react';

import { icons } from '../../icons.js';
import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

function Example() {
  const [active, setActive] = useState('');

  return (
    <div className="app-window">
      <Cockpit
        headline="Back Office"
        subheadline="Acme Corporate"
        nav="side"
        startPage
        startLabel="Dashboard"
        startIcon={icons.board}
        items={navItems}
        folders={navFolders}
        groups={navGroups}
        active={active}
        onNavigate={setActive}
      >
        <main className="app-page">{navItems.find((item) => item.id === active)?.label}</main>
      </Cockpit>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Cockpit } from 'picoui/vue';

import { icons } from '../../icons.js';
import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const active = ref('');
</script>

<template>
  <div class="app-window">
    <Cockpit
      headline="Back Office"
      subheadline="Acme Corporate"
      nav="side"
      start-page
      start-label="Dashboard"
      :start-icon="icons.board"
      :items="navItems"
      :folders="navFolders"
      :groups="navGroups"
      :active="active"
      @navigate="(id) => (active = id)"
    >
      <main class="app-page">{{ navItems.find((item) => item.id === active)?.label }}</main>
    </Cockpit>
  </div>
</template>
```

## Actions and user

The `actions`, the `user` with the `userMenu`, the slots `end` and `user-menu-header` (on top of the user's
menu) are those of the top bar; a sidebar has them too.

```html example
<div class="app-window">
  <ui-cockpit headline="Back Office">
    <ui-button slot="end" size="small">Feedback</ui-button>
    <main class="app-page">Chosen: <output>nothing yet</output></main>
  </ui-cockpit>
</div>
```

```ts example
import 'picoui/button';
import 'picoui/cockpit';

import { icons } from '../../icons.js';

const cockpit = document.querySelector('ui-cockpit')!;
const output = document.querySelector('output')!;

const choose = (text: string) => () => {
  output.value = text;
};

cockpit.actions = [
  {
    id: 'notifications',
    label: 'Notifications',
    icon: icons.bell,
    onSelect: choose('Notifications'),
  },
];

cockpit.user = { name: 'Anna Schmidt', detail: 'Administrator' };

cockpit.userMenu = [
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
import { Button, Cockpit } from 'picoui/react';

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
    <div className="app-window">
      <Cockpit
        headline="Back Office"
        actions={actions}
        user={{ name: 'Anna Schmidt', detail: 'Administrator' }}
        userMenu={userMenu}
        endContent={<Button size="small">Feedback</Button>}
      >
        <main className="app-page">
          Chosen: <output>{chosen}</output>
        </main>
      </Cockpit>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { MenuEntry, TopBarAction } from 'picoui/vue';
import { Button, Cockpit } from 'picoui/vue';

import { icons } from '../../icons.js';

const chosen = ref('nothing yet');

const actions: TopBarAction[] = [
  {
    id: 'notifications',
    label: 'Notifications',
    icon: icons.bell,
    onSelect: () => (chosen.value = 'Notifications'),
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
  <div class="app-window">
    <Cockpit
      headline="Back Office"
      :actions="actions"
      :user="{ name: 'Anna Schmidt', detail: 'Administrator' }"
      :user-menu="userMenu"
    >
      <template #end><Button size="small">Feedback</Button></template>
      <main class="app-page">Chosen: <output>{{ chosen }}</output></main>
    </Cockpit>
  </div>
</template>
```

## Open items

The items in `open` are tasks of a taskbar below the content. Closing one fires `close` (React: `onClose`, Vue: `@close`), and the app
takes it out of `open`. A right click on a task also closes the others.

```html example
<div class="app-window">
  <ui-cockpit headline="Back Office" active="home" start-page>
    <main class="app-page">Home</main>
  </ui-cockpit>
</div>
```

```ts example
import 'picoui/cockpit';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const cockpit = document.querySelector('ui-cockpit')!;
const page = document.querySelector('main')!;

function show(id: string) {
  cockpit.active = id;
  page.textContent = navItems.find((item) => item.id === id)?.label ?? '';

  if (id !== '' && !cockpit.open.includes(id)) {
    cockpit.open = [...cockpit.open, id];
  }
}

cockpit.items = navItems;
cockpit.folders = navFolders;
cockpit.groups = navGroups;
cockpit.open = ['home', 'time'];

cockpit.addEventListener('navigate', (event) => {
  event.preventDefault();
  show(event.detail.id);
});

cockpit.addEventListener('close', (event) => {
  cockpit.open = cockpit.open.filter((id) => id !== event.detail.id);

  if (cockpit.active === event.detail.id) {
    show(cockpit.open.at(-1) ?? '');
  }
});
```

```tsx example
import { useState } from 'react';

import { Cockpit } from 'picoui/react';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

type Tasks = {
  active: string;
  open: readonly string[];
};

function Example() {
  const [{ active, open }, setTasks] = useState<Tasks>({
    active: 'home',
    open: ['home', 'time'],
  });

  const show = (id: string) =>
    setTasks((tasks) => ({
      active: id,
      open: id === '' || tasks.open.includes(id) ? tasks.open : [...tasks.open, id],
    }));

  const close = (id: string) =>
    setTasks((tasks) => {
      const left = tasks.open.filter((each) => each !== id);

      return {
        active: tasks.active === id ? left.at(-1) ?? '' : tasks.active,
        open: left,
      };
    });

  return (
    <div className="app-window">
      <Cockpit
        headline="Back Office"
        startPage
        items={navItems}
        folders={navFolders}
        groups={navGroups}
        active={active}
        open={open}
        onNavigate={show}
        onClose={close}
      >
        <main className="app-page">{navItems.find((item) => item.id === active)?.label}</main>
      </Cockpit>
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Cockpit } from 'picoui/vue';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const active = ref('home');
const open = ref(['home', 'time']);

function show(id: string) {
  active.value = id;

  if (id !== '' && !open.value.includes(id)) {
    open.value.push(id);
  }
}

function close(id: string) {
  open.value = open.value.filter((each) => each !== id);

  if (active.value === id) {
    active.value = open.value.at(-1) ?? '';
  }
}
</script>

<template>
  <div class="app-window">
    <Cockpit
      headline="Back Office"
      start-page
      :items="navItems"
      :folders="navFolders"
      :groups="navGroups"
      :active="active"
      :open="open"
      @navigate="show"
      @close="close"
    >
      <main class="app-page">{{ navItems.find((item) => item.id === active)?.label }}</main>
    </Cockpit>
  </div>
</template>
```

## Pages outside the navigation

A page that is no item of the navigation (the app's settings) has its task too: it is one of `pages`, and `open` has
its id. It is the current one while `active` is its id.

```html example
<div class="app-window">
  <ui-cockpit headline="Back Office" active="settings">
    <main class="app-page">Settings</main>
  </ui-cockpit>
</div>
```

```ts example
import 'picoui/cockpit';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const cockpit = document.querySelector('ui-cockpit')!;

cockpit.items = navItems;
cockpit.folders = navFolders;
cockpit.groups = navGroups;

cockpit.pages = [{ id: 'settings', label: 'Settings', href: '/settings' }];
cockpit.open = ['home', 'settings'];

cockpit.addEventListener('navigate', (event) => event.preventDefault());
```

```tsx example
import { Cockpit } from 'picoui/react';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

<div className="app-window">
  <Cockpit
    headline="Back Office"
    items={navItems}
    folders={navFolders}
    groups={navGroups}
    active="settings"
    pages={[{ id: 'settings', label: 'Settings', href: '/settings' }]}
    open={['home', 'settings']}
    onNavigate={() => {}}
  >
    <main className="app-page">Settings</main>
  </Cockpit>
</div>;
```

```vue example
<script setup lang="ts">
import { Cockpit } from 'picoui/vue';

import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const pages = [{ id: 'settings', label: 'Settings', href: '/settings' }];
</script>

<template>
  <div class="app-window">
    <Cockpit
      headline="Back Office"
      :items="navItems"
      :folders="navFolders"
      :groups="navGroups"
      active="settings"
      :pages="pages"
      :open="['home', 'settings']"
      @navigate="() => {}"
    >
      <main class="app-page">Settings</main>
    </Cockpit>
  </div>
</template>
```

## In another language

Its own texts, e.g. the menu of a task (a right click on it) and the names of its buttons, are in the language of the
app root; the labels are the app's. `germanI18n` is the app's `I18nAdapter`, here with the messages of
`picoui/locales/de.json`.

```html example
<ui-app-root>
  <div class="app-window">
    <ui-cockpit headline="Back Office" active="employees" start-page>
      <main class="app-page">Inhalt</main>
    </ui-cockpit>
  </div>
</ui-app-root>
```

```ts example
import 'picoui/app-root';
import 'picoui/cockpit';

import { germanI18n } from '../../i18n.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;

const cockpit = document.querySelector('ui-cockpit')!;

cockpit.items = [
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
cockpit.open = ['employees', 'users'];

cockpit.addEventListener('navigate', (event) => {
  event.preventDefault();
  cockpit.active = event.detail.id;
});
```

```tsx example
import { useState } from 'react';

import type { NavTreeItem } from 'picoui/react';
import { AppRoot, Cockpit } from 'picoui/react';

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
      <div className="app-window">
        <Cockpit
          headline="Back Office"
          startPage
          items={items}
          active={active}
          open={['employees', 'users']}
          onNavigate={setActive}
        >
          <main className="app-page">Inhalt</main>
        </Cockpit>
      </div>
    </AppRoot>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { NavTreeItem } from 'picoui/vue';
import { AppRoot, Cockpit } from 'picoui/vue';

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
    <div class="app-window">
      <Cockpit
        headline="Back Office"
        start-page
        :items="items"
        :active="active"
        :open="['employees', 'users']"
        @navigate="(id) => (active = id)"
      >
        <main class="app-page">Inhalt</main>
      </Cockpit>
    </div>
  </AppRoot>
</template>
```
