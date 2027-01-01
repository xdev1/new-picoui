# Typography

Headings and texts in the theme's sizes: the page's own text, beside the elements.

## Headings

A heading's `level` (1 to 6) is its place in the page's outline, for assistive technology, and its size. Without one,
it is a level 2.

```html example
<ui-heading level="1">Supervisory Board</ui-heading>
<ui-heading>Members</ui-heading>
<ui-heading level="3">Chair</ui-heading>
<ui-heading level="4">Contact</ui-heading>
<ui-heading level="5">Office hours</ui-heading>
<ui-heading level="6">Notes</ui-heading>
```

```tsx example
import { Heading } from 'picoui/react';

<>
  <Heading level={1}>Supervisory Board</Heading>
  <Heading>Members</Heading>
  <Heading level={3}>Chair</Heading>
  <Heading level={4}>Contact</Heading>
  <Heading level={5}>Office hours</Heading>
  <Heading level={6}>Notes</Heading>
</>;
```

```vue example
<script setup lang="ts">
import { Heading } from 'picoui/vue';
</script>

<template>
  <Heading :level="1">Supervisory Board</Heading>
  <Heading>Members</Heading>
  <Heading :level="3">Chair</Heading>
  <Heading :level="4">Contact</Heading>
  <Heading :level="5">Office hours</Heading>
  <Heading :level="6">Notes</Heading>
</template>
```

## Heading sizes

A heading's `size` is the level whose size it has, whatever its own level: its place in the page's outline stays, only
its look changes. Here a page's title, a level 1, in the size of a level 3, and a section's, a level 2, in the size of
a level 5.

```html example
<ui-heading level="1" size="3">Settings</ui-heading>
<ui-heading level="2" size="5">Notifications</ui-heading>
```

```tsx example
import { Heading } from 'picoui/react';

<>
  <Heading level={1} size={3}>Settings</Heading>
  <Heading level={2} size={5}>Notifications</Heading>
</>;
```

```vue example
<script setup lang="ts">
import { Heading } from 'picoui/vue';
</script>

<template>
  <Heading :level="1" :size="3">Settings</Heading>
  <Heading :level="2" :size="5">Notifications</Heading>
</template>
```

## Texts

A text's `size` is one of the theme's three: `small`, `medium` (the default) or `large`. Its content may have links and
emphasis.

```html example
<ui-text size="large">The board meets four times a year.</ui-text>
<ui-text>Its members are elected for <b>four years</b>; the chair is chosen among them.</ui-text>
<ui-text size="small">Last changed on Dec 4, 2026.</ui-text>
```

```tsx example
import { Text } from 'picoui/react';

<>
  <Text size="large">The board meets four times a year.</Text>
  <Text>
    Its members are elected for <b>four years</b>; the chair is chosen among them.
  </Text>
  <Text size="small">Last changed on Dec 4, 2026.</Text>
</>;
```

```vue example
<script setup lang="ts">
import { Text } from 'picoui/vue';
</script>

<template>
  <Text size="large">The board meets four times a year.</Text>
  <Text>Its members are elected for <b>four years</b>; the chair is chosen among them.</Text>
  <Text size="small">Last changed on Dec 4, 2026.</Text>
</template>
```

## Text tones

A text's `tone` is what its color says: `neutral` (the default), `muted` for a secondary text, and `success`,
`warning` or `danger` for a state. The words say it too: the color alone tells nothing to someone who does not see it.

```html example
<ui-text>The board meets four times a year.</ui-text>
<ui-text tone="muted">Last changed on Dec 4, 2026.</ui-text>
<ui-text tone="success">All members have confirmed.</ui-text>
<ui-text tone="warning">Two members have not answered yet.</ui-text>
<ui-text tone="danger">The meeting has no quorum.</ui-text>
```

```tsx example
import { Text } from 'picoui/react';

<>
  <Text>The board meets four times a year.</Text>
  <Text tone="muted">Last changed on Dec 4, 2026.</Text>
  <Text tone="success">All members have confirmed.</Text>
  <Text tone="warning">Two members have not answered yet.</Text>
  <Text tone="danger">The meeting has no quorum.</Text>
</>;
```

```vue example
<script setup lang="ts">
import { Text } from 'picoui/vue';
</script>

<template>
  <Text>The board meets four times a year.</Text>
  <Text tone="muted">Last changed on Dec 4, 2026.</Text>
  <Text tone="success">All members have confirmed.</Text>
  <Text tone="warning">Two members have not answered yet.</Text>
  <Text tone="danger">The meeting has no quorum.</Text>
</template>
```
