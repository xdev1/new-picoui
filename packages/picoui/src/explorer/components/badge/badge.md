# Badge

A short text in a pill, e.g. the status of a record. Only a display: it has no click.

## Tones

The `tone` is the color: `neutral` (the default), `info`, `success`, `warning` or `danger`. The text says what it means.

```html example
<ui-badge>Draft</ui-badge>
<ui-badge tone="info">New</ui-badge>
<ui-badge tone="success">Active</ui-badge>
<ui-badge tone="warning">Expiring</ui-badge>
<ui-badge tone="danger">Overdue</ui-badge>
```

```tsx example
import { Badge } from 'picoui/react';

<>
  <Badge>Draft</Badge> <Badge tone="info">New</Badge> <Badge tone="success">Active</Badge>{' '}
  <Badge tone="warning">Expiring</Badge> <Badge tone="danger">Overdue</Badge>
</>;
```

```vue example
<script setup lang="ts">
import { Badge } from 'picoui/vue';
</script>

<template>
  <div class="app-buttons">
    <Badge>Draft</Badge>
    <Badge tone="info">New</Badge>
    <Badge tone="success">Active</Badge>
    <Badge tone="warning">Expiring</Badge>
    <Badge tone="danger">Overdue</Badge>
  </div>
</template>
```

## Appearances

The `appearance` is how the tone shows: `filled` (the default) a pill in the tone's color, `tinted` a pill in a light
tint of it, `outlined` a line around the text, `dot` a dot before plain text.

```html example
<ui-badge tone="success">Filled</ui-badge>
<ui-badge tone="success" appearance="tinted">Tinted</ui-badge>
<ui-badge tone="success" appearance="outlined">Outlined</ui-badge>
<ui-badge tone="success" appearance="dot">Dot</ui-badge>
```

```tsx example
import { Badge } from 'picoui/react';

<>
  <Badge tone="success">Filled</Badge> <Badge tone="success" appearance="tinted">Tinted</Badge>{' '}
  <Badge tone="success" appearance="outlined">Outlined</Badge> <Badge tone="success" appearance="dot">Dot</Badge>
</>;
```

```vue example
<script setup lang="ts">
import { Badge } from 'picoui/vue';
</script>

<template>
  <div class="app-buttons">
    <Badge tone="success">Filled</Badge>
    <Badge tone="success" appearance="tinted">Tinted</Badge>
    <Badge tone="success" appearance="outlined">Outlined</Badge>
    <Badge tone="success" appearance="dot">Dot</Badge>
  </div>
</template>
```

## Icon

The content may have an icon beside the text, drawn in the text's color.

```html example
<ui-badge tone="success">
  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
    <path d="m5 12 5 5L20 7" />
  </svg>
  Approved
</ui-badge>
```

```tsx example
import { Badge } from 'picoui/react';

<Badge tone="success">
  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
    <path d="m5 12 5 5L20 7" />
  </svg>
  Approved
</Badge>;
```

```vue example
<script setup lang="ts">
import { Badge } from 'picoui/vue';
</script>

<template>
  <Badge tone="success">
    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
      <path d="m5 12 5 5L20 7" />
    </svg>
    Approved
  </Badge>
</template>
```

## In a page header

The page header has a place for badges after its title.

```html example
<ui-page-header heading="Supervisory Board">
  <ui-badge slot="badges" tone="success">Active</ui-badge>
  <ui-badge slot="badges">Internal</ui-badge>
</ui-page-header>
```

```tsx example
import { Badge, PageHeader } from 'picoui/react';

<PageHeader
  heading="Supervisory Board"
  badges={
    <>
      <Badge tone="success">Active</Badge>
      <Badge>Internal</Badge>
    </>
  }
/>;
```

```vue example
<script setup lang="ts">
import { Badge, PageHeader } from 'picoui/vue';
</script>

<template>
  <PageHeader heading="Supervisory Board">
    <template #badges>
      <Badge tone="success">Active</Badge>
      <Badge>Internal</Badge>
    </template>
  </PageHeader>
</template>
```
