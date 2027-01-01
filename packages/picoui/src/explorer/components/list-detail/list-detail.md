# List with detail

A list of entries and, beside it, what the app shows of the chosen one. With the keyboard, the arrows move through the list
and choose.

## Entries

The entries are data (`items`): each has an `id` and a `label`, a `description` below it and a short `detail` at the end of
its line. What shows beside the list is the app's own content, for the entry that is `selected`.

```html example
<ui-list-detail label="Rooms" selected="library" style="height: 20rem">
  <ui-heading level="3">Library</ui-heading>
</ui-list-detail>
```

```ts example
import 'picoui/heading';
import 'picoui/list-detail';

const list = document.querySelector('ui-list-detail')!;

list.items = [
  {
    id: 'atrium',
    label: 'Atrium',
    description: '40 seats, ground floor',
    detail: 'Free',
  },
  {
    id: 'library',
    label: 'Library',
    description: '12 seats, first floor',
    detail: 'Until 3 PM',
  },
  {
    id: 'studio',
    label: 'Studio',
    description: '6 seats, second floor',
    detail: 'Free',
  },
];

list.addEventListener('select', (event) => {
  const room = list.items.find(({ id }) => id === event.detail.id);

  document.querySelector('ui-heading')!.textContent = room?.label ?? '';
});
```

```tsx example
import { useState } from 'react';

import type { ListDetailItem } from 'picoui/react';
import { Heading, ListDetail } from 'picoui/react';

const rooms: ListDetailItem[] = [
  {
    id: 'atrium',
    label: 'Atrium',
    description: '40 seats, ground floor',
    detail: 'Free',
  },
  {
    id: 'library',
    label: 'Library',
    description: '12 seats, first floor',
    detail: 'Until 3 PM',
  },
  {
    id: 'studio',
    label: 'Studio',
    description: '6 seats, second floor',
    detail: 'Free',
  },
];

function Example() {
  const [selected, setSelected] = useState('library');

  return (
    <ListDetail
      label="Rooms"
      items={rooms}
      selected={selected}
      onSelect={setSelected}
      style={{ height: '20rem' }}
    >
      <Heading level={3}>{rooms.find(({ id }) => id === selected)?.label}</Heading>
    </ListDetail>
  );
}
```

```vue example
<script setup lang="ts">
import { computed, ref } from 'vue';

import type { ListDetailItem } from 'picoui/vue';
import { Heading, ListDetail } from 'picoui/vue';

const rooms: ListDetailItem[] = [
  {
    id: 'atrium',
    label: 'Atrium',
    description: '40 seats, ground floor',
    detail: 'Free',
  },
  {
    id: 'library',
    label: 'Library',
    description: '12 seats, first floor',
    detail: 'Until 3 PM',
  },
  {
    id: 'studio',
    label: 'Studio',
    description: '6 seats, second floor',
    detail: 'Free',
  },
];

const selected = ref('library');
const room = computed(() => rooms.find(({ id }) => id === selected.value));
</script>

<template>
  <ListDetail v-model:selected="selected" label="Rooms" :items="rooms" style="height: 20rem">
    <Heading :level="3">{{ room?.label }}</Heading>
  </ListDetail>
</template>
```

## Groups and new entries

Entries with a `group` are below its heading, in the order the groups first appear. One that is `marked` has a bold label
and a dot, e.g. an unread message.

```html example
<ui-list-detail label="Messages" selected="invoice" style="height: 20rem">
  <ui-stack gap="small">
    <ui-heading level="3"></ui-heading>
    <ui-text></ui-text>
  </ui-stack>
</ui-list-detail>
```

```ts example
import 'picoui/heading';
import 'picoui/list-detail';
import 'picoui/stack';
import 'picoui/text';

import { itemOf, messages } from './data.js';

const list = document.querySelector('ui-list-detail')!;

function show(id: string) {
  const message = messages.find((each) => each.id === id);

  document.querySelector('ui-heading')!.textContent = message?.subject ?? '';
  document.querySelector('ui-text')!.textContent = message?.text ?? '';
}

list.items = messages.map(itemOf);
list.addEventListener('select', (event) => show(event.detail.id));
show(list.selected);
```

```tsx example
import { useState } from 'react';

import { Heading, ListDetail, Stack, Text } from 'picoui/react';

import { itemOf, messages } from './data.js';

const items = messages.map(itemOf);

function Example() {
  const [selected, setSelected] = useState('invoice');
  const message = messages.find(({ id }) => id === selected);

  return (
    <ListDetail
      label="Messages"
      items={items}
      selected={selected}
      onSelect={setSelected}
      style={{ height: '20rem' }}
    >
      <Stack gap="small">
        <Heading level={3}>{message?.subject}</Heading>
        <Text>{message?.text}</Text>
      </Stack>
    </ListDetail>
  );
}
```

```vue example
<script setup lang="ts">
import { computed, ref } from 'vue';

import { Heading, ListDetail, Stack, Text } from 'picoui/vue';

import { itemOf, messages } from './data.js';

const items = messages.map(itemOf);
const selected = ref('invoice');
const message = computed(() => messages.find(({ id }) => id === selected.value));
</script>

<template>
  <ListDetail v-model:selected="selected" label="Messages" :items="items" style="height: 20rem">
    <Stack gap="small">
      <Heading :level="3">{{ message?.subject }}</Heading>
      <Text>{{ message?.text }}</Text>
    </Stack>
  </ListDetail>
</template>
```

## Above the list, nothing chosen

The slot `top` stays above the list while it scrolls: a search, a filter, buttons. The slot `empty` shows while nothing is
chosen.

```html example
<ui-list-detail label="Messages" style="height: 20rem">
  <ui-text-field slot="top" label="Search" clearable></ui-text-field>
  <ui-text></ui-text>
  <ui-status-view
    slot="empty"
    kind="empty"
    heading="No message selected"
    message="Choose one in the list."
  ></ui-status-view>
</ui-list-detail>
```

```ts example
import 'picoui/list-detail';
import 'picoui/status-view';
import 'picoui/text';
import 'picoui/text-field';

import { itemOf, messages } from './data.js';

const list = document.querySelector('ui-list-detail')!;
const search = document.querySelector('ui-text-field')!;
const items = messages.map(itemOf);

list.items = items;

list.addEventListener('select', (event) => {
  const message = messages.find(({ id }) => id === event.detail.id);

  document.querySelector('ui-text')!.textContent = message?.text ?? '';
});

search.addEventListener('input', () => {
  list.items = items.filter(({ label }) => label.toLowerCase().includes(search.value.toLowerCase()));
});
```

```tsx example
import { useState } from 'react';

import { ListDetail, StatusView, Text, TextField } from 'picoui/react';

import { itemOf, messages } from './data.js';

const items = messages.map(itemOf);

function Example() {
  const [selected, setSelected] = useState('');
  const [text, setText] = useState('');

  return (
    <ListDetail
      label="Messages"
      items={items.filter(({ label }) => label.toLowerCase().includes(text.toLowerCase()))}
      selected={selected}
      onSelect={setSelected}
      topContent={<TextField label="Search" clearable value={text} onChange={setText} />}
      emptyContent={<StatusView kind="empty" heading="No message selected" message="Choose one in the list." />}
      style={{ height: '20rem' }}
    >
      <Text>{messages.find(({ id }) => id === selected)?.text}</Text>
    </ListDetail>
  );
}
```

```vue example
<script setup lang="ts">
import { computed, ref } from 'vue';

import { ListDetail, StatusView, Text, TextField } from 'picoui/vue';

import { itemOf, messages } from './data.js';

const selected = ref('');
const text = ref('');

const items = computed(() =>
  messages.map(itemOf).filter(({ label }) => label.toLowerCase().includes(text.value.toLowerCase()))
);

const message = computed(() => messages.find(({ id }) => id === selected.value));
</script>

<template>
  <ListDetail v-model:selected="selected" label="Messages" :items="items" style="height: 20rem">
    <template #top>
      <TextField v-model="text" label="Search" clearable />
    </template>
    <template #empty>
      <StatusView kind="empty" heading="No message selected" message="Choose one in the list." />
    </template>
    <Text>{{ message?.text }}</Text>
  </ListDetail>
</template>
```

## A menu per entry

An entry's `menu` opens with the right click, the ContextMenu key and the ⋯ at its end. Its entries are the
[menu button](#menus)'s.

```html example
<ui-list-detail label="Messages" selected="agenda" style="height: 20rem"></ui-list-detail>
```

```ts example
import 'picoui/list-detail';

import { itemOf, messages } from './data.js';

document.querySelector('ui-list-detail')!.items = messages.map((message) => ({
  ...itemOf(message),
  menu: [
    { label: 'Reply' },
    { label: 'Archive' },
    { label: 'Delete', danger: true },
  ],
}));
```

```tsx example
import type { ListDetailItem } from 'picoui/react';
import { ListDetail } from 'picoui/react';

import { itemOf, messages } from './data.js';

const items = messages.map((message): ListDetailItem => ({
  ...itemOf(message),
  menu: [
    { label: 'Reply' },
    { label: 'Archive' },
    { label: 'Delete', danger: true },
  ],
}));

function Example() {
  return <ListDetail label="Messages" items={items} style={{ height: '20rem' }} />;
}
```

```vue example
<script setup lang="ts">
import type { ListDetailItem } from 'picoui/vue';
import { ListDetail } from 'picoui/vue';

import { itemOf, messages } from './data.js';

const items = messages.map((message): ListDetailItem => ({
  ...itemOf(message),
  menu: [
    { label: 'Reply' },
    { label: 'Archive' },
    { label: 'Delete', danger: true },
  ],
}));
</script>

<template>
  <ListDetail label="Messages" :items="items" style="height: 20rem" />
</template>
```

## An action per group

A group of `groups` may have an `action`: a button at the end of its heading, e.g. to add an entry. Such a group
shows also while it has no entries, and before the groups that only the entries name.

```html example
<ui-list-detail label="Messages" selected="agenda" style="height: 20rem"></ui-list-detail>
```

```ts example
import type { ListDetailItem } from 'picoui';
import 'picoui/list-detail';

import { icons } from '../../icons.js';
import { itemOf, messages } from './data.js';

const list = document.querySelector('ui-list-detail')!;
const drafts: ListDetailItem[] = [];

const show = () => {
  list.items = [...drafts, ...messages.map(itemOf)];
};

list.groups = [
  {
    name: 'Drafts',
    action: {
      icon: icons.plus,
      label: 'New draft',
      onSelect: () => {
        drafts.push({ id: `draft-${drafts.length + 1}`, label: `Draft ${drafts.length + 1}`, group: 'Drafts' });
        show();
      },
    },
  },
];

show();
```

```tsx example
import { useState } from 'react';

import type { ListDetailGroup, ListDetailItem } from 'picoui/react';
import { ListDetail } from 'picoui/react';

import { icons } from '../../icons.js';
import { itemOf, messages } from './data.js';

function Example() {
  const [drafts, setDrafts] = useState<readonly ListDetailItem[]>([]);

  const groups: ListDetailGroup[] = [
    {
      name: 'Drafts',
      action: {
        icon: icons.plus,
        label: 'New draft',
        onSelect: () =>
          setDrafts([
            ...drafts,
            { id: `draft-${drafts.length + 1}`, label: `Draft ${drafts.length + 1}`, group: 'Drafts' },
          ]),
      },
    },
  ];

  return (
    <ListDetail
      label="Messages"
      items={[...drafts, ...messages.map(itemOf)]}
      groups={groups}
      style={{ height: '20rem' }}
    />
  );
}
```

```vue example
<script setup lang="ts">
import { computed, ref } from 'vue';

import type { ListDetailGroup, ListDetailItem } from 'picoui/vue';
import { ListDetail } from 'picoui/vue';

import { icons } from '../../icons.js';
import { itemOf, messages } from './data.js';

const drafts = ref<ListDetailItem[]>([]);
const items = computed(() => [...drafts.value, ...messages.map(itemOf)]);

const groups: ListDetailGroup[] = [
  {
    name: 'Drafts',
    action: {
      icon: icons.plus,
      label: 'New draft',
      onSelect: () => {
        const number = drafts.value.length + 1;

        drafts.value.push({ id: `draft-${number}`, label: `Draft ${number}`, group: 'Drafts' });
      },
    },
  },
];
</script>

<template>
  <ListDetail label="Messages" :items="items" :groups="groups" style="height: 20rem" />
</template>
```

## Own look

An entry's `content` is the app's own, in place of its texts, only to be seen: no buttons or links in it. The `label` stays
its name for assistive technology.

```html example
<ui-list-detail label="Servers" list-width="14em" style="height: 12rem"></ui-list-detail>
```

```ts example
import 'picoui/badge';
import 'picoui/list-detail';

const badge = (text: string, tone: 'success' | 'warning') => {
  const element = document.createElement('ui-badge');

  element.tone = tone;
  element.textContent = text;

  return element;
};

document.querySelector('ui-list-detail')!.items = [
  {
    id: 'server-1',
    label: 'Server 1: running',
    content: () => badge('Server 1', 'success'),
  },
  {
    id: 'server-2',
    label: 'Server 2: slow',
    content: () => badge('Server 2', 'warning'),
  },
];
```

```tsx example
import type { ListDetailItem } from 'picoui/react';
import { Badge, ListDetail } from 'picoui/react';

const items: ListDetailItem[] = [
  {
    id: 'server-1',
    label: 'Server 1: running',
    content: <Badge tone="success">Server 1</Badge>,
  },
  {
    id: 'server-2',
    label: 'Server 2: slow',
    content: <Badge tone="warning">Server 2</Badge>,
  },
];

function Example() {
  return <ListDetail label="Servers" items={items} listWidth="14em" style={{ height: '12rem' }} />;
}
```

```vue example
<script setup lang="ts">
import { h } from 'vue';

import type { ListDetailItem } from 'picoui/vue';
import { Badge, ListDetail } from 'picoui/vue';

const items: ListDetailItem[] = [
  {
    id: 'server-1',
    label: 'Server 1: running',
    content: h(Badge, { tone: 'success' }, () => 'Server 1'),
  },
  {
    id: 'server-2',
    label: 'Server 2: slow',
    content: h(Badge, { tone: 'warning' }, () => 'Server 2'),
  },
];
</script>

<template>
  <ListDetail label="Servers" :items="items" list-width="14em" style="height: 12rem" />
</template>
```

## A width to drag

With `resizable` the user drags the line between the list and the content, or moves it with the arrow keys. The list's
width is the element's `list-width` then, and `resize` tells when the user is done: an app keeps it for the next time.

```html example
<ui-list-detail label="Rooms" selected="library" list-width="16em" resizable style="height: 14rem">
  <ui-text>The list is 16em wide.</ui-text>
</ui-list-detail>
```

```ts example
import 'picoui/list-detail';
import 'picoui/text';

const list = document.querySelector('ui-list-detail')!;

list.items = [
  {
    id: 'atrium',
    label: 'Atrium',
    description: '40 seats, ground floor',
  },
  {
    id: 'library',
    label: 'Library',
    description: '12 seats, first floor',
  },
  {
    id: 'studio',
    label: 'Studio',
    description: '6 seats, second floor',
  },
];

list.addEventListener('resize', () => {
  document.querySelector('ui-text')!.textContent = `The list is ${list.listWidth} wide.`;
});
```

```tsx example
import { useState } from 'react';

import type { ListDetailItem } from 'picoui/react';
import { ListDetail, Text } from 'picoui/react';

const rooms: ListDetailItem[] = [
  {
    id: 'atrium',
    label: 'Atrium',
    description: '40 seats, ground floor',
  },
  {
    id: 'library',
    label: 'Library',
    description: '12 seats, first floor',
  },
  {
    id: 'studio',
    label: 'Studio',
    description: '6 seats, second floor',
  },
];

function Example() {
  const [width, setWidth] = useState('16em');

  return (
    <ListDetail
      label="Rooms"
      items={rooms}
      selected="library"
      listWidth={width}
      resizable
      onResize={setWidth}
      style={{ height: '14rem' }}
    >
      <Text>The list is {width} wide.</Text>
    </ListDetail>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { ListDetailItem } from 'picoui/vue';
import { ListDetail, Text } from 'picoui/vue';

const rooms: ListDetailItem[] = [
  {
    id: 'atrium',
    label: 'Atrium',
    description: '40 seats, ground floor',
  },
  {
    id: 'library',
    label: 'Library',
    description: '12 seats, first floor',
  },
  {
    id: 'studio',
    label: 'Studio',
    description: '6 seats, second floor',
  },
];

const width = ref('16em');
</script>

<template>
  <ListDetail
    v-model:list-width="width"
    label="Rooms"
    :items="rooms"
    selected="library"
    resizable
    style="height: 14rem"
  >
    <Text>The list is {{ width }} wide.</Text>
  </ListDetail>
</template>
```

## In a narrow place

Narrower than `45em` (its own width), only the list shows, then the chosen entry's content below a button back to the list.
The way back is a `select` with an empty id.

```html example
<ui-list-detail label="Rooms" style="max-width: 24rem; height: 14rem">
  <ui-text>This room is free.</ui-text>
</ui-list-detail>
```

```ts example
import 'picoui/list-detail';
import 'picoui/text';

document.querySelector('ui-list-detail')!.items = [
  {
    id: 'atrium',
    label: 'Atrium',
    description: '40 seats, ground floor',
    detail: 'Free',
  },
  {
    id: 'library',
    label: 'Library',
    description: '12 seats, first floor',
    detail: 'Until 3 PM',
  },
  {
    id: 'studio',
    label: 'Studio',
    description: '6 seats, second floor',
    detail: 'Free',
  },
];
```

```tsx example
import type { ListDetailItem } from 'picoui/react';
import { ListDetail, Text } from 'picoui/react';

const rooms: ListDetailItem[] = [
  {
    id: 'atrium',
    label: 'Atrium',
    description: '40 seats, ground floor',
    detail: 'Free',
  },
  {
    id: 'library',
    label: 'Library',
    description: '12 seats, first floor',
    detail: 'Until 3 PM',
  },
  {
    id: 'studio',
    label: 'Studio',
    description: '6 seats, second floor',
    detail: 'Free',
  },
];

function Example() {
  return (
    <ListDetail label="Rooms" items={rooms} style={{ maxWidth: '24rem', height: '14rem' }}>
      <Text>This room is free.</Text>
    </ListDetail>
  );
}
```

```vue example
<script setup lang="ts">
import type { ListDetailItem } from 'picoui/vue';
import { ListDetail, Text } from 'picoui/vue';

const rooms: ListDetailItem[] = [
  {
    id: 'atrium',
    label: 'Atrium',
    description: '40 seats, ground floor',
    detail: 'Free',
  },
  {
    id: 'library',
    label: 'Library',
    description: '12 seats, first floor',
    detail: 'Until 3 PM',
  },
  {
    id: 'studio',
    label: 'Studio',
    description: '6 seats, second floor',
    detail: 'Free',
  },
];
</script>

<template>
  <ListDetail label="Rooms" :items="rooms" style="max-width: 24rem; height: 14rem">
    <Text>This room is free.</Text>
  </ListDetail>
</template>
```

## In another language

The Back button, the text of an empty list and what assistive technology reads of a new entry are the provider's texts.

```html example
<ui-app-root>
  <ui-list-detail label="Räume" style="max-width: 24rem; height: 14rem">
    <ui-text>Dieser Raum ist frei.</ui-text>
  </ui-list-detail>
</ui-app-root>
```

```ts example
import 'picoui/list-detail';
import 'picoui/text';

import { germanI18n } from '../../i18n.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;

document.querySelector('ui-list-detail')!.items = [
  {
    id: 'atrium',
    label: 'Atrium',
    description: '40 Plätze, Erdgeschoss',
  },
  {
    id: 'library',
    label: 'Bibliothek',
    description: '12 Plätze, erster Stock',
  },
];
```

```tsx example
import type { ListDetailItem } from 'picoui/react';
import { AppRoot, ListDetail, Text } from 'picoui/react';

import { germanI18n } from '../../i18n.js';

const rooms: ListDetailItem[] = [
  {
    id: 'atrium',
    label: 'Atrium',
    description: '40 Plätze, Erdgeschoss',
  },
  {
    id: 'library',
    label: 'Bibliothek',
    description: '12 Plätze, erster Stock',
  },
];

function Example() {
  return (
    <AppRoot i18n={germanI18n}>
      <ListDetail label="Räume" items={rooms} style={{ maxWidth: '24rem', height: '14rem' }}>
        <Text>Dieser Raum ist frei.</Text>
      </ListDetail>
    </AppRoot>
  );
}
```

```vue example
<script setup lang="ts">
import type { ListDetailItem } from 'picoui/vue';
import { AppRoot, ListDetail, Text } from 'picoui/vue';

import { germanI18n } from '../../i18n.js';

const rooms: ListDetailItem[] = [
  {
    id: 'atrium',
    label: 'Atrium',
    description: '40 Plätze, Erdgeschoss',
  },
  {
    id: 'library',
    label: 'Bibliothek',
    description: '12 Plätze, erster Stock',
  },
];
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <ListDetail label="Räume" :items="rooms" style="max-width: 24rem; height: 14rem">
      <Text>Dieser Raum ist frei.</Text>
    </ListDetail>
  </AppRoot>
</template>
```
