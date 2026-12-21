# Quick search

A dialog that finds pages, records and commands by a typed text. A key opens it anywhere on the page (Ctrl+K, on a Mac
⌘K), or the app does, e.g. from a button of its header.

In this explorer, that key opens the explorer's own quick search (the first on the page takes the key): the examples
open by their buttons.

## Entries

The quick search searches its `items` itself: every typed word must be in an entry's label, description or group, the best
match first. A `group` is the heading of its entries. Choosing an entry fires `select` (React: `onSelect`, Vue:
`@select`).

```html example
<ui-cluster>
  <ui-button type="button">Search</ui-button>
  <ui-text>Nothing chosen yet</ui-text>
  <ui-quick-search placeholder="Search pages"></ui-quick-search>
</ui-cluster>
```

```ts example
import 'picoui/button';
import 'picoui/quick-search';

const search = document.querySelector('ui-quick-search')!;
const chosen = document.querySelector('ui-text')!;

search.items = [
  {
    id: 'home',
    label: 'Home',
    description: 'What happens today',
  },
  {
    id: 'boards',
    label: 'Boards',
    description: 'All boards and their members',
    group: 'Meetings',
  },
  {
    id: 'minutes',
    label: 'Minutes',
    description: 'Of every board meeting',
    group: 'Meetings',
  },
  {
    id: 'users',
    label: 'Users',
    description: 'Who may sign in',
    group: 'Administration',
  },
  {
    id: 'settings',
    label: 'Settings',
    group: 'Administration',
  },
];

document.querySelector('ui-button')!.addEventListener('click', () => {
  search.open = true;
});

search.addEventListener('select', (event) => {
  chosen.textContent = `Chosen: ${event.detail.id}`;
});
```

```tsx example
import { useState } from 'react';

import type { QuickSearchItem } from 'picoui/react';
import { Button, Cluster, QuickSearch, Text } from 'picoui/react';

const items: QuickSearchItem[] = [
  {
    id: 'home',
    label: 'Home',
    description: 'What happens today',
  },
  {
    id: 'boards',
    label: 'Boards',
    description: 'All boards and their members',
    group: 'Meetings',
  },
  {
    id: 'minutes',
    label: 'Minutes',
    description: 'Of every board meeting',
    group: 'Meetings',
  },
  {
    id: 'users',
    label: 'Users',
    description: 'Who may sign in',
    group: 'Administration',
  },
  {
    id: 'settings',
    label: 'Settings',
    group: 'Administration',
  },
];

function Example() {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState('');

  return (
    <Cluster>
      <Button type="button" onClick={() => setOpen(true)}>Search</Button>
      <Text>{chosen === '' ? 'Nothing chosen yet' : `Chosen: ${chosen}`}</Text>
      <QuickSearch placeholder="Search pages" items={items} open={open} onToggle={setOpen} onSelect={setChosen} />
    </Cluster>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { QuickSearchItem } from 'picoui/vue';
import { Button, Cluster, QuickSearch, Text } from 'picoui/vue';

const items: QuickSearchItem[] = [
  {
    id: 'home',
    label: 'Home',
    description: 'What happens today',
  },
  {
    id: 'boards',
    label: 'Boards',
    description: 'All boards and their members',
    group: 'Meetings',
  },
  {
    id: 'minutes',
    label: 'Minutes',
    description: 'Of every board meeting',
    group: 'Meetings',
  },
  {
    id: 'users',
    label: 'Users',
    description: 'Who may sign in',
    group: 'Administration',
  },
  {
    id: 'settings',
    label: 'Settings',
    group: 'Administration',
  },
];

const open = ref(false);
const chosen = ref('');
</script>

<template>
  <Cluster>
    <Button type="button" @click="open = true">Search</Button>
    <Text>{{ chosen === '' ? 'Nothing chosen yet' : `Chosen: ${chosen}` }}</Text>
    <QuickSearch v-model:open="open" placeholder="Search pages" :items="items" @select="(id) => (chosen = id)" />
  </Cluster>
</template>
```

## Recent entries

While nothing is typed, the entries of `recent` (their ids, the newest first) are the first section. The app keeps
that list: here it adds each chosen entry, and shows the last three.

```html example
<ui-cluster>
  <ui-button type="button">Search</ui-button>
  <ui-quick-search placeholder="Search pages"></ui-quick-search>
</ui-cluster>
```

```ts example
import 'picoui/button';
import 'picoui/quick-search';

const search = document.querySelector('ui-quick-search')!;

search.items = [
  {
    id: 'home',
    label: 'Home',
    description: 'What happens today',
  },
  {
    id: 'boards',
    label: 'Boards',
    description: 'All boards and their members',
    group: 'Meetings',
  },
  {
    id: 'minutes',
    label: 'Minutes',
    description: 'Of every board meeting',
    group: 'Meetings',
  },
  {
    id: 'users',
    label: 'Users',
    description: 'Who may sign in',
    group: 'Administration',
  },
  {
    id: 'settings',
    label: 'Settings',
    group: 'Administration',
  },
];

search.recent = ['minutes'];

document.querySelector('ui-button')!.addEventListener('click', () => {
  search.open = true;
});

search.addEventListener('select', (event) => {
  const { id } = event.detail;

  search.recent = [id, ...search.recent.filter((each) => each !== id)].slice(0, 3);
});
```

```tsx example
import { useState } from 'react';

import type { QuickSearchItem } from 'picoui/react';
import { Button, Cluster, QuickSearch } from 'picoui/react';

const items: QuickSearchItem[] = [
  {
    id: 'home',
    label: 'Home',
    description: 'What happens today',
  },
  {
    id: 'boards',
    label: 'Boards',
    description: 'All boards and their members',
    group: 'Meetings',
  },
  {
    id: 'minutes',
    label: 'Minutes',
    description: 'Of every board meeting',
    group: 'Meetings',
  },
  {
    id: 'users',
    label: 'Users',
    description: 'Who may sign in',
    group: 'Administration',
  },
  {
    id: 'settings',
    label: 'Settings',
    group: 'Administration',
  },
];

function Example() {
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState(['minutes']);

  return (
    <Cluster>
      <Button type="button" onClick={() => setOpen(true)}>Search</Button>
      <QuickSearch
        placeholder="Search pages"
        items={items}
        recent={recent}
        open={open}
        onToggle={setOpen}
        onSelect={(id) => setRecent([id, ...recent.filter((each) => each !== id)].slice(0, 3))}
      />
    </Cluster>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { QuickSearchItem } from 'picoui/vue';
import { Button, Cluster, QuickSearch } from 'picoui/vue';

const items: QuickSearchItem[] = [
  {
    id: 'home',
    label: 'Home',
    description: 'What happens today',
  },
  {
    id: 'boards',
    label: 'Boards',
    description: 'All boards and their members',
    group: 'Meetings',
  },
  {
    id: 'minutes',
    label: 'Minutes',
    description: 'Of every board meeting',
    group: 'Meetings',
  },
  {
    id: 'users',
    label: 'Users',
    description: 'Who may sign in',
    group: 'Administration',
  },
  {
    id: 'settings',
    label: 'Settings',
    group: 'Administration',
  },
];

const open = ref(false);
const recent = ref(['minutes']);

function remember(id: string) {
  recent.value = [id, ...recent.value.filter((each) => each !== id)].slice(0, 3);
}
</script>

<template>
  <Cluster>
    <Button type="button" @click="open = true">Search</Button>
    <QuickSearch v-model:open="open" placeholder="Search pages" :items="items" :recent="recent" @select="remember" />
  </Cluster>
</template>
```

## Loaded results

`load` gives more entries for the typed text, e.g. a server's records: asked once the user pauses, shown after the items'
matches. It filters and orders them itself; its `signal` aborts the request of an older text. Type "board" or "nord".

```html example
<ui-cluster>
  <ui-button type="button">Search</ui-button>
  <ui-text>Nothing chosen yet</ui-text>
  <ui-quick-search placeholder="Search pages and customers"></ui-quick-search>
</ui-cluster>
```

```ts example
import 'picoui/button';
import 'picoui/quick-search';

import { pages } from './data.js';
import { findCustomers } from './server.js';

const search = document.querySelector('ui-quick-search')!;
const chosen = document.querySelector('ui-text')!;

search.items = pages;
search.load = (query, signal) => findCustomers(query, signal);

document.querySelector('ui-button')!.addEventListener('click', () => {
  search.open = true;
});

search.addEventListener('select', (event) => {
  chosen.textContent = `Chosen: ${event.detail.id}`;
});
```

```tsx example
import { useState } from 'react';

import { Button, Cluster, QuickSearch, Text } from 'picoui/react';

import { pages } from './data.js';
import { findCustomers } from './server.js';

function Example() {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState('');

  return (
    <Cluster>
      <Button type="button" onClick={() => setOpen(true)}>Search</Button>
      <Text>{chosen === '' ? 'Nothing chosen yet' : `Chosen: ${chosen}`}</Text>
      <QuickSearch
        placeholder="Search pages and customers"
        items={pages}
        load={findCustomers}
        open={open}
        onToggle={setOpen}
        onSelect={setChosen}
      />
    </Cluster>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, Cluster, QuickSearch, Text } from 'picoui/vue';

import { pages } from './data.js';
import { findCustomers } from './server.js';

const open = ref(false);
const chosen = ref('');
</script>

<template>
  <Cluster>
    <Button type="button" @click="open = true">Search</Button>
    <Text>{{ chosen === '' ? 'Nothing chosen yet' : `Chosen: ${chosen}` }}</Text>
    <QuickSearch
      v-model:open="open"
      placeholder="Search pages and customers"
      :items="pages"
      :load="findCustomers"
      @select="(id) => (chosen = id)"
    />
  </Cluster>
</template>
```

## Commands

An entry with an `onSelect` is a command: choosing it calls the function, and fires no `select`.

```html example
<ui-cluster>
  <ui-button type="button">Commands</ui-button>
  <ui-badge>Draft</ui-badge>
  <ui-quick-search placeholder="Type a command"></ui-quick-search>
</ui-cluster>
```

```ts example
import 'picoui/badge';
import 'picoui/button';
import 'picoui/quick-search';

const search = document.querySelector('ui-quick-search')!;
const status = document.querySelector('ui-badge')!;

const set = (text: string, tone: 'neutral' | 'success' | 'danger') => () => {
  status.textContent = text;
  status.tone = tone;
};

search.items = [
  {
    id: 'approve',
    label: 'Approve the minutes',
    group: 'Minutes',
    onSelect: set('Approved', 'success'),
  },
  {
    id: 'reject',
    label: 'Reject the minutes',
    group: 'Minutes',
    onSelect: set('Rejected', 'danger'),
  },
  {
    id: 'draft',
    label: 'Back to draft',
    group: 'Minutes',
    onSelect: set('Draft', 'neutral'),
  },
];

document.querySelector('ui-button')!.addEventListener('click', () => {
  search.open = true;
});
```

```tsx example
import { useState } from 'react';

import type { BadgeTone, QuickSearchItem } from 'picoui/react';
import { Badge, Button, Cluster, QuickSearch } from 'picoui/react';

function Example() {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<{ text: string; tone: BadgeTone }>({
    text: 'Draft',
    tone: 'neutral',
  });

  const set = (text: string, tone: BadgeTone) => () =>
    setStatus({
      text,
      tone,
    });

  const items: QuickSearchItem[] = [
    {
      id: 'approve',
      label: 'Approve the minutes',
      group: 'Minutes',
      onSelect: set('Approved', 'success'),
    },
    {
      id: 'reject',
      label: 'Reject the minutes',
      group: 'Minutes',
      onSelect: set('Rejected', 'danger'),
    },
    {
      id: 'draft',
      label: 'Back to draft',
      group: 'Minutes',
      onSelect: set('Draft', 'neutral'),
    },
  ];

  return (
    <Cluster>
      <Button type="button" onClick={() => setOpen(true)}>Commands</Button>
      <Badge tone={status.tone}>{status.text}</Badge>
      <QuickSearch placeholder="Type a command" items={items} open={open} onToggle={setOpen} />
    </Cluster>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { BadgeTone, QuickSearchItem } from 'picoui/vue';
import { Badge, Button, Cluster, QuickSearch } from 'picoui/vue';

const open = ref(false);
const status = ref<{ text: string; tone: BadgeTone }>({
  text: 'Draft',
  tone: 'neutral',
});

const set = (text: string, tone: BadgeTone) => () => {
  status.value = { text, tone };
};

const items: QuickSearchItem[] = [
  {
    id: 'approve',
    label: 'Approve the minutes',
    group: 'Minutes',
    onSelect: set('Approved', 'success'),
  },
  {
    id: 'reject',
    label: 'Reject the minutes',
    group: 'Minutes',
    onSelect: set('Rejected', 'danger'),
  },
  {
    id: 'draft',
    label: 'Back to draft',
    group: 'Minutes',
    onSelect: set('Draft', 'neutral'),
  },
];
</script>

<template>
  <Cluster>
    <Button type="button" @click="open = true">Commands</Button>
    <Badge :tone="status.tone">{{ status.text }}</Badge>
    <QuickSearch v-model:open="open" placeholder="Type a command" :items="items" />
  </Cluster>
</template>
```

## Shortcut

The `shortcut` is the key that opens and closes it: modifiers and one key, joined by `+` (`Mod+K` by default; `Mod` is
⌘ on a Mac, else Ctrl), or none (`shortcut=""`). A key without Ctrl, Alt or ⌘ does nothing while the user types in a
field. Here it is `/`: press it.

```html example
<ui-stack>
  <ui-text>Press / to search, also from the button. In the field, it is a slash.</ui-text>
  <ui-cluster>
    <ui-button type="button">Search</ui-button>
    <ui-text-field label="Note" style="width: 16rem"></ui-text-field>
  </ui-cluster>
  <ui-quick-search shortcut="/"></ui-quick-search>
</ui-stack>
```

```ts example
import 'picoui/button';
import 'picoui/quick-search';
import 'picoui/text-field';

import { pages } from './data.js';

const search = document.querySelector('ui-quick-search')!;

search.items = pages;

document.querySelector('ui-button')!.addEventListener('click', () => {
  search.open = true;
});
```

```tsx example
import { useState } from 'react';

import { Button, Cluster, QuickSearch, Stack, Text, TextField } from 'picoui/react';

import { pages } from './data.js';

function Example() {
  const [open, setOpen] = useState(false);

  return (
    <Stack>
      <Text>Press / to search, also from the button. In the field, it is a slash.</Text>
      <Cluster>
        <Button type="button" onClick={() => setOpen(true)}>Search</Button>
        <TextField label="Note" style={{ width: '16rem' }} />
      </Cluster>
      <QuickSearch shortcut="/" items={pages} open={open} onToggle={setOpen} />
    </Stack>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, Cluster, QuickSearch, Stack, Text, TextField } from 'picoui/vue';

import { pages } from './data.js';

const open = ref(false);
</script>

<template>
  <Stack>
    <Text>Press / to search, also from the button. In the field, it is a slash.</Text>
    <Cluster>
      <Button type="button" @click="open = true">Search</Button>
      <TextField label="Note" style="width: 16rem" />
    </Cluster>
    <QuickSearch v-model:open="open" shortcut="/" :items="pages" />
  </Stack>
</template>
```

## Below a bar

With an `anchor` the dialog opens over that element, at its top edge and centered in it: here the content below a
top bar, so the dialog hangs from the bar. `appearance="dark"` gives it the bar's dark look in every color scheme.

```html example
<div class="app-search-frame">
  <ui-top-bar headline="Back Office"></ui-top-bar>
  <main class="app-search-content">
    <ui-text>The search opens below the bar.</ui-text>
  </main>
  <ui-quick-search appearance="dark" placeholder="Search pages"></ui-quick-search>
</div>
```

```ts example
import 'picoui/quick-search';
import 'picoui/top-bar';

import { icons } from '../../icons.js';
import { pages } from './data.js';

const search = document.querySelector('ui-quick-search')!;

search.anchor = document.querySelector('main');
search.items = pages;

document.querySelector('ui-top-bar')!.actions = [
  {
    id: 'search',
    label: 'Search',
    icon: icons.search,
    onSelect: () => {
      search.open = true;
    },
  },
];
```

```tsx example
import { useState } from 'react';

import { QuickSearch, Text, TopBar } from 'picoui/react';

import { icons } from '../../icons.js';
import { pages } from './data.js';

function Example() {
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState<HTMLElement | null>(null);

  return (
    <div className="app-search-frame">
      <TopBar
        headline="Back Office"
        actions={[{
          id: 'search',
          label: 'Search',
          icon: icons.search,
          onSelect: () => setOpen(true),
        }]}
      />
      <main className="app-search-content" ref={setContent}>
        <Text>The search opens below the bar.</Text>
      </main>
      <QuickSearch
        appearance="dark"
        placeholder="Search pages"
        anchor={content}
        items={pages}
        open={open}
        onToggle={setOpen}
      />
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { TopBarAction } from 'picoui/vue';
import { QuickSearch, Text, TopBar } from 'picoui/vue';

import { icons } from '../../icons.js';
import { pages } from './data.js';

const open = ref(false);
const content = ref<HTMLElement | null>(null);

const actions: TopBarAction[] = [
  {
    id: 'search',
    label: 'Search',
    icon: icons.search,
    onSelect: () => {
      open.value = true;
    },
  },
];
</script>

<template>
  <div class="app-search-frame">
    <TopBar headline="Back Office" :actions="actions" />
    <main ref="content" class="app-search-content">
      <Text>The search opens below the bar.</Text>
    </main>
    <QuickSearch v-model:open="open" appearance="dark" placeholder="Search pages" :anchor="content" :items="pages" />
  </div>
</template>
```

## In a cockpit

The cockpit knows nothing of the quick search: one of its `actions` opens it, `pinned`, so it stays in the head line of a
narrow window. The quick search takes the cockpit's items as they are, and its `select` goes the way of the cockpit's
`navigate`.

```html example
<div class="app-window">
  <ui-cockpit headline="Back Office" active="home">
    <main class="app-page">Home</main>
  </ui-cockpit>
  <ui-quick-search placeholder="Search pages"></ui-quick-search>
</div>
```

```ts example
import 'picoui/cockpit';
import 'picoui/quick-search';

import { icons } from '../../icons.js';
import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const cockpit = document.querySelector('ui-cockpit')!;
const search = document.querySelector('ui-quick-search')!;
const page = document.querySelector('main')!;

const show = (id: string) => {
  cockpit.active = id;
  page.textContent = navItems.find((item) => item.id === id)?.label ?? '';
};

cockpit.items = navItems;
cockpit.folders = navFolders;
cockpit.groups = navGroups;

cockpit.actions = [
  {
    id: 'search',
    label: `Search (${search.shortcutLabel})`,
    icon: icons.search,
    pinned: true,
    onSelect: () => {
      search.open = true;
    },
  },
];

search.items = navItems;

cockpit.addEventListener('navigate', (event) => {
  event.preventDefault();
  show(event.detail.id);
});

search.addEventListener('select', (event) => {
  event.preventDefault();
  show(event.detail.id);
});
```

```tsx example
import { useCallback, useState } from 'react';

import type { QuickSearchElement } from 'picoui';
import type { TopBarAction } from 'picoui/react';
import { Cockpit, QuickSearch } from 'picoui/react';

import { icons } from '../../icons.js';
import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

function Example() {
  const [active, setActive] = useState('home');
  const [searching, setSearching] = useState(false);
  const [keys, setKeys] = useState('');

  // The shortcut as its keys show it, read from the element.
  const search = useCallback((element: QuickSearchElement | null) => setKeys(element?.shortcutLabel ?? ''), []);

  const actions: TopBarAction[] = [
    {
      id: 'search',
      label: `Search (${keys})`,
      icon: icons.search,
      pinned: true,
      onSelect: () => setSearching(true),
    },
  ];

  return (
    <div className="app-window">
      <Cockpit
        headline="Back Office"
        items={navItems}
        folders={navFolders}
        groups={navGroups}
        actions={actions}
        active={active}
        onNavigate={setActive}
      >
        <main className="app-page">{navItems.find((item) => item.id === active)?.label}</main>
      </Cockpit>
      <QuickSearch
        ref={search}
        placeholder="Search pages"
        items={navItems}
        open={searching}
        onToggle={setSearching}
        onSelect={setActive}
      />
    </div>
  );
}
```

```vue example
<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue';

import type { TopBarAction } from 'picoui/vue';
import { Cockpit, QuickSearch } from 'picoui/vue';

import { icons } from '../../icons.js';
import { navFolders, navGroups, navItems } from '../nav-tree/data.js';

const active = ref('home');
const searching = ref(false);
const keys = ref('');
const search = useTemplateRef('search');

// The shortcut as its keys show it, read from the element.
onMounted(() => {
  keys.value = search.value?.$el.shortcutLabel ?? '';
});

const actions = computed((): TopBarAction[] => [
  {
    id: 'search',
    label: `Search (${keys.value})`,
    icon: icons.search,
    pinned: true,
    onSelect: () => {
      searching.value = true;
    },
  },
]);
</script>

<template>
  <div class="app-window">
    <Cockpit
      headline="Back Office"
      :items="navItems"
      :folders="navFolders"
      :groups="navGroups"
      :actions="actions"
      :active="active"
      @navigate="(id) => (active = id)"
    >
      <main class="app-page">{{ navItems.find((item) => item.id === active)?.label }}</main>
    </Cockpit>
    <QuickSearch
      ref="search"
      v-model:open="searching"
      placeholder="Search pages"
      :items="navItems"
      @select="(id) => (active = id)"
    />
  </div>
</template>
```

## In another language

The placeholder, the status line, the keys' hints and the keys' names of `shortcutLabel` ("Strg K") are the provider's
texts.

```html example
<ui-app-root>
  <ui-cluster>
    <ui-button type="button">Suche</ui-button>
    <ui-quick-search></ui-quick-search>
  </ui-cluster>
</ui-app-root>
```

```ts example
import 'picoui/button';
import 'picoui/quick-search';

import { germanI18n } from '../../i18n.js';

const search = document.querySelector('ui-quick-search')!;

document.querySelector('ui-app-root')!.i18n = germanI18n;

search.items = [
  {
    id: 'boards',
    label: 'Gremien',
    description: 'Alle Gremien und ihre Mitglieder',
    group: 'Sitzungen',
  },
  {
    id: 'minutes',
    label: 'Protokolle',
    description: 'Von jeder Sitzung',
    group: 'Sitzungen',
  },
];

document.querySelector('ui-button')!.addEventListener('click', () => {
  search.open = true;
});
```

```tsx example
import { useState } from 'react';

import type { QuickSearchItem } from 'picoui/react';
import { AppRoot, Button, Cluster, QuickSearch } from 'picoui/react';

import { germanI18n } from '../../i18n.js';

const items: QuickSearchItem[] = [
  {
    id: 'boards',
    label: 'Gremien',
    description: 'Alle Gremien und ihre Mitglieder',
    group: 'Sitzungen',
  },
  {
    id: 'minutes',
    label: 'Protokolle',
    description: 'Von jeder Sitzung',
    group: 'Sitzungen',
  },
];

function Example() {
  const [open, setOpen] = useState(false);

  return (
    <AppRoot i18n={germanI18n}>
      <Cluster>
        <Button type="button" onClick={() => setOpen(true)}>Suche</Button>
        <QuickSearch items={items} open={open} onToggle={setOpen} />
      </Cluster>
    </AppRoot>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { QuickSearchItem } from 'picoui/vue';
import { AppRoot, Button, Cluster, QuickSearch } from 'picoui/vue';

import { germanI18n } from '../../i18n.js';

const items: QuickSearchItem[] = [
  {
    id: 'boards',
    label: 'Gremien',
    description: 'Alle Gremien und ihre Mitglieder',
    group: 'Sitzungen',
  },
  {
    id: 'minutes',
    label: 'Protokolle',
    description: 'Von jeder Sitzung',
    group: 'Sitzungen',
  },
];

const open = ref(false);
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <Cluster>
      <Button type="button" @click="open = true">Suche</Button>
      <QuickSearch v-model:open="open" :items="items" />
    </Cluster>
  </AppRoot>
</template>
```
