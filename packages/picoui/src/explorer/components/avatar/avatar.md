# Avatar

A person or a thing as a small picture: a photo, an icon or the name's initials. Only a display.

## Initials

Without a picture the avatar shows the initials of its `name`: the first letters of its first and its last word, of one word
its first two letters.

```html example
<ui-cluster>
  <ui-avatar name="Priya Nair"></ui-avatar>
  <ui-avatar name="Tom Okafor"></ui-avatar>
  <ui-avatar name="Mia van der Lindgren"></ui-avatar>
  <ui-avatar name="Support"></ui-avatar>
</ui-cluster>
```

```tsx example
import { Avatar, Cluster } from 'picoui/react';

<Cluster>
  <Avatar name="Priya Nair" />
  <Avatar name="Tom Okafor" />
  <Avatar name="Mia van der Lindgren" />
  <Avatar name="Support" />
</Cluster>;
```

```vue example
<script setup lang="ts">
import { Avatar, Cluster } from 'picoui/vue';
</script>

<template>
  <Cluster>
    <Avatar name="Priya Nair" />
    <Avatar name="Tom Okafor" />
    <Avatar name="Mia van der Lindgren" />
    <Avatar name="Support" />
  </Cluster>
</template>
```

## Pictures

The picture of `src` covers the avatar. While it does not load (the second one here), the initials show.

```html example
<ui-cluster>
  <ui-avatar name="Priya Nair" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Crect width='8' height='8' fill='%23f4b183'/%3E%3Ccircle cx='4' cy='3' r='1.6' fill='%237a4a2b'/%3E%3Cpath d='M1 8a3 3 0 0 1 6 0' fill='%232f5d8a'/%3E%3C/svg%3E"></ui-avatar>
  <ui-avatar name="Tom Okafor" src="data:image/png,none"></ui-avatar>
</ui-cluster>
```

```tsx example
import { Avatar, Cluster } from 'picoui/react';

import { picture } from './data.js';

<Cluster>
  <Avatar name="Priya Nair" src={picture} />
  <Avatar name="Tom Okafor" src="data:image/png,none" />
</Cluster>;
```

```vue example
<script setup lang="ts">
import { Avatar, Cluster } from 'picoui/vue';

import { picture } from './data.js';
</script>

<template>
  <Cluster>
    <Avatar name="Priya Nair" :src="picture" />
    <Avatar name="Tom Okafor" src="data:image/png,none" />
  </Cluster>
</template>
```

## Sizes

The `size`: `small` for a row of a table, `medium` (the default), `large` for a header, `extra-large` for a profile.

```html example
<ui-cluster>
  <ui-avatar name="Priya Nair" size="small"></ui-avatar>
  <ui-avatar name="Priya Nair"></ui-avatar>
  <ui-avatar name="Priya Nair" size="large"></ui-avatar>
  <ui-avatar name="Priya Nair" size="extra-large"></ui-avatar>
</ui-cluster>
```

```tsx example
import { Avatar, Cluster } from 'picoui/react';

<Cluster>
  <Avatar name="Priya Nair" size="small" />
  <Avatar name="Priya Nair" />
  <Avatar name="Priya Nair" size="large" />
  <Avatar name="Priya Nair" size="extra-large" />
</Cluster>;
```

```vue example
<script setup lang="ts">
import { Avatar, Cluster } from 'picoui/vue';
</script>

<template>
  <Cluster>
    <Avatar name="Priya Nair" size="small" />
    <Avatar name="Priya Nair" />
    <Avatar name="Priya Nair" size="large" />
    <Avatar name="Priya Nair" size="extra-large" />
  </Cluster>
</template>
```

## Shapes

The `shape`: a `circle` (the default) for a person, a `square` for anything else, e.g. a workspace or a team.

```html example
<ui-cluster>
  <ui-avatar name="Priya Nair" size="large"></ui-avatar>
  <ui-avatar name="Acme" shape="square" size="large"></ui-avatar>
  <ui-avatar name="Design team" shape="square" size="large"></ui-avatar>
</ui-cluster>
```

```tsx example
import { Avatar, Cluster } from 'picoui/react';

<Cluster>
  <Avatar name="Priya Nair" size="large" />
  <Avatar name="Acme" shape="square" size="large" />
  <Avatar name="Design team" shape="square" size="large" />
</Cluster>;
```

```vue example
<script setup lang="ts">
import { Avatar, Cluster } from 'picoui/vue';
</script>

<template>
  <Cluster>
    <Avatar name="Priya Nair" size="large" />
    <Avatar name="Acme" shape="square" size="large" />
    <Avatar name="Design team" shape="square" size="large" />
  </Cluster>
</template>
```

## Icons

The avatar's content shows in place of the initials: an icon for a thing whose initials would say little, e.g. a channel.
The `name` is still what screen readers read.

```html example
<ui-cluster>
  <ui-avatar name="Channel general" size="large">
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
      <path d="M5 9h14M5 15h14M11 4l-4 16M17 4l-4 16" />
    </svg>
  </ui-avatar>
  <ui-avatar name="Private channel" size="large">
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M5 13a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  </ui-avatar>
</ui-cluster>
```

```tsx example
import { Avatar, Cluster } from 'picoui/react';

<Cluster>
  <Avatar name="Channel general" size="large">
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="M5 9h14M5 15h14M11 4l-4 16M17 4l-4 16" />
    </svg>
  </Avatar>
  <Avatar name="Private channel" size="large">
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 13a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  </Avatar>
</Cluster>;
```

```vue example
<script setup lang="ts">
import { Avatar, Cluster } from 'picoui/vue';
</script>

<template>
  <Cluster>
    <Avatar name="Channel general" size="large">
      <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <path d="M5 9h14M5 15h14M11 4l-4 16M17 4l-4 16" />
      </svg>
    </Avatar>
    <Avatar name="Private channel" size="large">
      <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M5 13a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM8 11V7a4 4 0 0 1 8 0v4" />
      </svg>
    </Avatar>
  </Cluster>
</template>
```
