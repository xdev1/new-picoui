# Breadcrumb

The way to the current page: the pages above it, each a step back, then the current one.

## Items

The entries are the property `items`. The last one is the current page: it is text, also with an `href`.

```html example
<ui-breadcrumb></ui-breadcrumb>
```

```ts example
import 'picoui/breadcrumb';

const breadcrumb = document.querySelector('ui-breadcrumb')!;

breadcrumb.items = [
  { label: 'Boards', href: '#breadcrumb/items' },
  { label: 'Supervisory Board', href: '#breadcrumb/items' },
  { label: 'Meeting of December 14' },
];
```

```tsx example
import { Breadcrumb } from 'picoui/react';

<Breadcrumb
  items={[
    { label: 'Boards', href: '#breadcrumb/items' },
    { label: 'Supervisory Board', href: '#breadcrumb/items' },
    { label: 'Meeting of December 14' },
  ]}
/>;
```

```vue example
<script setup lang="ts">
import { Breadcrumb } from 'picoui/vue';

const items = [
  { label: 'Boards', href: '#breadcrumb/items' },
  { label: 'Supervisory Board', href: '#breadcrumb/items' },
  { label: 'Meeting of December 14' },
];
</script>

<template>
  <Breadcrumb :items="items" />
</template>
```

## Icons

An entry may have an icon before its label: a CSS image, in the entry's color.

```html example
<ui-breadcrumb></ui-breadcrumb>
```

```ts example
import 'picoui/breadcrumb';

import { homeIcon } from './data.js';

const breadcrumb = document.querySelector('ui-breadcrumb')!;

breadcrumb.items = [
  {
    label: 'Home',
    href: '#breadcrumb/icons',
    icon: homeIcon,
  },
  { label: 'Boards', href: '#breadcrumb/icons' },
  { label: 'Supervisory Board' },
];
```

```tsx example
import { Breadcrumb } from 'picoui/react';

import { homeIcon } from './data.js';

<Breadcrumb
  items={[
    {
      label: 'Home',
      href: '#breadcrumb/icons',
      icon: homeIcon,
    },
    { label: 'Boards', href: '#breadcrumb/icons' },
    { label: 'Supervisory Board' },
  ]}
/>;
```

```vue example
<script setup lang="ts">
import { Breadcrumb } from 'picoui/vue';

import { homeIcon } from './data.js';

const items = [
  {
    label: 'Home',
    href: '#breadcrumb/icons',
    icon: homeIcon,
  },
  { label: 'Boards', href: '#breadcrumb/icons' },
  { label: 'Supervisory Board' },
];
</script>

<template>
  <Breadcrumb :items="items" />
</template>
```

## Markup

The entries written as items in the breadcrumb's content, in place of data. They are never shown themselves: the
breadcrumb reads them, and follows their changes.

```html example
<ui-breadcrumb>
  <ui-breadcrumb-item href="#breadcrumb/markup">Boards</ui-breadcrumb-item>
  <ui-breadcrumb-item href="#breadcrumb/markup">Supervisory Board</ui-breadcrumb-item>
  <ui-breadcrumb-item>Meeting of December 14</ui-breadcrumb-item>
</ui-breadcrumb>
```

```tsx example
import { Breadcrumb, BreadcrumbItem } from 'picoui/react';

<Breadcrumb>
  <BreadcrumbItem href="#breadcrumb/markup">Boards</BreadcrumbItem>
  <BreadcrumbItem href="#breadcrumb/markup">Supervisory Board</BreadcrumbItem>
  <BreadcrumbItem>Meeting of December 14</BreadcrumbItem>
</Breadcrumb>;
```

```vue example
<script setup lang="ts">
import { Breadcrumb, BreadcrumbItem } from 'picoui/vue';
</script>

<template>
  <Breadcrumb>
    <BreadcrumbItem href="#breadcrumb/markup">Boards</BreadcrumbItem>
    <BreadcrumbItem href="#breadcrumb/markup">Supervisory Board</BreadcrumbItem>
    <BreadcrumbItem>Meeting of December 14</BreadcrumbItem>
  </Breadcrumb>
</template>
```

## Router

A click on an entry fires `navigate`. An app's router cancels it and navigates itself; else the page is opened by
script.

```html example
<ui-stack gap="small">
  <ui-breadcrumb></ui-breadcrumb>
  <ui-text size="small" class="app-result">The router went nowhere yet.</ui-text>
</ui-stack>
```

```ts example
import 'picoui/breadcrumb';
import 'picoui/stack';
import 'picoui/text';

const breadcrumb = document.querySelector('ui-breadcrumb')!;
const result = document.querySelector('.app-result')!;

breadcrumb.items = [
  { label: 'Boards', href: '/boards' },
  { label: 'Supervisory Board', href: '/boards/7' },
  { label: 'Meeting of December 14' },
];

breadcrumb.addEventListener('navigate', (event) => {
  event.preventDefault();
  result.textContent = `The router went to ${event.detail.href}.`;
});
```

```tsx example
import { useState } from 'react';

import { Breadcrumb, Stack, Text } from 'picoui/react';

const items = [
  { label: 'Boards', href: '/boards' },
  { label: 'Supervisory Board', href: '/boards/7' },
  { label: 'Meeting of December 14' },
];

function Example() {
  const [href, setHref] = useState('');

  return (
    <Stack gap="small">
      <Breadcrumb items={items} onNavigate={setHref} />
      <Text size="small">{href === '' ? 'The router went nowhere yet.' : `The router went to ${href}.`}</Text>
    </Stack>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Breadcrumb, Stack, Text } from 'picoui/vue';

const href = ref('');

const items = [
  { label: 'Boards', href: '/boards' },
  { label: 'Supervisory Board', href: '/boards/7' },
  { label: 'Meeting of December 14' },
];

function navigate(to: string) {
  href.value = to;
}
</script>

<template>
  <Stack gap="small">
    <Breadcrumb :items="items" @navigate="navigate" />
    <Text size="small">{{ href === '' ? 'The router went nowhere yet.' : `The router went to ${href}.` }}</Text>
  </Stack>
</template>
```

## Compact

The short form, for a narrow place like a phone's header: only the entry before the current one, as a step back, and
the current page.

```html example
<ui-breadcrumb compact style="max-width: 20rem"></ui-breadcrumb>
```

```ts example
import 'picoui/breadcrumb';

const breadcrumb = document.querySelector('ui-breadcrumb')!;

breadcrumb.items = [
  { label: 'Boards', href: '#breadcrumb/compact' },
  { label: 'Supervisory Board', href: '#breadcrumb/compact' },
  { label: 'Meeting of December 14' },
];
```

```tsx example
import { Breadcrumb } from 'picoui/react';

<Breadcrumb
  compact
  style={{ maxWidth: '20rem' }}
  items={[
    { label: 'Boards', href: '#breadcrumb/compact' },
    { label: 'Supervisory Board', href: '#breadcrumb/compact' },
    { label: 'Meeting of December 14' },
  ]}
/>;
```

```vue example
<script setup lang="ts">
import { Breadcrumb } from 'picoui/vue';

const items = [
  { label: 'Boards', href: '#breadcrumb/compact' },
  { label: 'Supervisory Board', href: '#breadcrumb/compact' },
  { label: 'Meeting of December 14' },
];
</script>

<template>
  <Breadcrumb compact style="max-width: 20rem" :items="items" />
</template>
```

## In another language

The breadcrumb's name for assistive tech ("Breadcrumb") is the provider's text; `label` gives it another one.

```html example
<ui-app-root>
  <ui-breadcrumb></ui-breadcrumb>
</ui-app-root>
```

```ts example
import 'picoui/breadcrumb';

import { germanI18n } from '../../i18n.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;

document.querySelector('ui-breadcrumb')!.items = [
  { label: 'Gremien', href: '#breadcrumb/in-another-language' },
  { label: 'Aufsichtsrat' },
];
```

```tsx example
import { AppRoot, Breadcrumb } from 'picoui/react';

import { germanI18n } from '../../i18n.js';

<AppRoot i18n={germanI18n}>
  <Breadcrumb
    items={[
      { label: 'Gremien', href: '#breadcrumb/in-another-language' },
      { label: 'Aufsichtsrat' },
    ]}
  />
</AppRoot>;
```

```vue example
<script setup lang="ts">
import { AppRoot, Breadcrumb } from 'picoui/vue';

import { germanI18n } from '../../i18n.js';

const items = [
  { label: 'Gremien', href: '#breadcrumb/in-another-language' },
  { label: 'Aufsichtsrat' },
];
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <Breadcrumb :items="items" />
  </AppRoot>
</template>
```
