# Link

A link in the theme's look, in the size of the text around it: to another page of the app, or to another site.

## In a text

With an `href` the element is the link. It is underlined, so it differs from the text by more than its color.

```html example
<ui-text>
  Members can be invited by every owner of a board. See
  <ui-link href="#link/in-a-text">Roles and rights</ui-link> for what each role may do.
</ui-text>
```

```tsx example
import { Link, Text } from 'picoui/react';

<Text>
  Members can be invited by every owner of a board. See <Link href="#link/in-a-text">Roles and rights</Link>{' '}
  for what each role may do.
</Text>;
```

```vue example
<script setup lang="ts">
import { Link, Text } from 'picoui/vue';
</script>

<template>
  <Text>
    Members can be invited by every owner of a board. See
    <Link href="#link/in-a-text">Roles and rights</Link> for what each role may do.
  </Text>
</template>
```

## New tab

`target` and `rel` are the link's, as on an `<a>`: a page of another site opens in a new tab.

```html example
<ui-text>
  The dates follow
  <ui-link href="https://en.wikipedia.org/wiki/ISO_8601" target="_blank" rel="noreferrer">ISO 8601</ui-link>.
</ui-text>
```

```tsx example
import { Link, Text } from 'picoui/react';

<Text>
  The dates follow <Link href="https://en.wikipedia.org/wiki/ISO_8601" target="_blank" rel="noreferrer">ISO 8601</Link>.
</Text>;
```

```vue example
<script setup lang="ts">
import { Link, Text } from 'picoui/vue';
</script>

<template>
  <Text>
    The dates follow
    <Link href="https://en.wikipedia.org/wiki/ISO_8601" target="_blank" rel="noreferrer">ISO 8601</Link>.
  </Text>
</template>
```

## Router

A plain click fires `navigate` before the browser follows the link. An app's router cancels it and navigates
itself, so the page is not loaded again. A click with a modifier key (a new tab) stays the browser's.

```html example
<ui-stack gap="small">
  <ui-text>Open <ui-link href="/boards/b1">Board 1</ui-link> or <ui-link href="/boards/b2">Board 2</ui-link>.</ui-text>
  <ui-text size="small" class="app-result">The router went nowhere yet.</ui-text>
</ui-stack>
```

```ts example
import 'picoui/link';
import 'picoui/stack';
import 'picoui/text';

const result = document.querySelector('.app-result')!;

for (const link of document.querySelectorAll('ui-link')) {
  link.addEventListener('navigate', (event) => {
    event.preventDefault();
    result.textContent = `The router went to ${event.detail.href}.`;
  });
}
```

```tsx example
import { useState } from 'react';

import { Link, Stack, Text } from 'picoui/react';

function Example() {
  const [href, setHref] = useState('');

  return (
    <Stack gap="small">
      <Text>
        Open <Link href="/boards/b1" onNavigate={setHref}>Board 1</Link> or{' '}
        <Link href="/boards/b2" onNavigate={setHref}>Board 2</Link>.
      </Text>
      <Text size="small">{href === '' ? 'The router went nowhere yet.' : `The router went to ${href}.`}</Text>
    </Stack>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Link, Stack, Text } from 'picoui/vue';

const href = ref('');

function navigate(to: string) {
  href.value = to;
}
</script>

<template>
  <Stack gap="small">
    <Text>
      Open <Link href="/boards/b1" @navigate="navigate">Board 1</Link> or
      <Link href="/boards/b2" @navigate="navigate">Board 2</Link>.
    </Text>
    <Text size="small">{{ href === '' ? 'The router went nowhere yet.' : `The router went to ${href}.` }}</Text>
  </Stack>
</template>
```

## Own link

Without an `href` the link is the `<a>` in the content, and the element gives it the look: for the link component of
an app's router, which renders its own `<a>` (typed routes, preloading). Here a plain `<a>` stands for it.

```html example
<ui-text>
  The board's members are listed in
  <ui-link><a href="#link/own-link">Members</a></ui-link>.
</ui-text>
```

```tsx example
import { Link, Text } from 'picoui/react';

<Text>
  The board's members are listed in{' '}
  <Link>
    <a href="#link/own-link">Members</a>
  </Link>.
</Text>;
```

```vue example
<script setup lang="ts">
import { Link, Text } from 'picoui/vue';
</script>

<template>
  <Text>
    The board's members are listed in
    <Link><a href="#link/own-link">Members</a></Link>.
  </Text>
</template>
```
