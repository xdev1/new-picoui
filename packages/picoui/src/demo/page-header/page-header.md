# Page header

The header of a page: its title with its badges, its subtitle below, and its actions at the end of the line. Each part
shows only when it is given.

## Title

The page's title is its `heading`.

```html example
<ui-page-header heading="Supervisory Board"></ui-page-header>
```

```tsx example
import { PageHeader } from '@local/picoui/react';

<PageHeader heading="Supervisory Board" />;
```

```vue example
<script setup lang="ts">
import { PageHeader } from '@local/picoui/vue';
</script>

<template>
  <PageHeader heading="Supervisory Board" />
</template>
```

## Subtitle

A `subheading` shows below the title, muted.

```html example
<ui-page-header heading="Supervisory Board" subheading="Acme AG · 9 members"></ui-page-header>
```

```tsx example
import { PageHeader } from '@local/picoui/react';

<PageHeader heading="Supervisory Board" subheading="Acme AG · 9 members" />;
```

```vue example
<script setup lang="ts">
import { PageHeader } from '@local/picoui/vue';
</script>

<template>
  <PageHeader heading="Supervisory Board" subheading="Acme AG · 9 members" />
</template>
```

## Badges

The `badges` follow the title, e.g. a status. Any other content fits there too.

```html example
<ui-page-header heading="Supervisory Board">
  <ui-badge slot="badges" tone="success">Active</ui-badge>
</ui-page-header>
```

```tsx example
import { Badge, PageHeader } from '@local/picoui/react';

<PageHeader
  heading="Supervisory Board"
  badges={<Badge tone="success">Active</Badge>}
/>;
```

```vue example
<script setup lang="ts">
import { Badge, PageHeader } from '@local/picoui/vue';
</script>

<template>
  <PageHeader heading="Supervisory Board">
    <template #badges><Badge tone="success">Active</Badge></template>
  </PageHeader>
</template>
```

## Actions

The `actions` are at the end of the line, e.g. the buttons that change the page's record.

```html example
<ui-page-header heading="Supervisory Board" subheading="Acme AG · 9 members">
  <ui-button slot="actions" size="small">Edit</ui-button>
  <ui-button slot="actions" size="small" variant="danger">Delete</ui-button>
</ui-page-header>
```

```tsx example
import { Button, PageHeader } from '@local/picoui/react';

<PageHeader
  heading="Supervisory Board"
  subheading="Acme AG · 9 members"
  actions={
    <>
      <Button size="small">Edit</Button>
      <Button size="small" variant="danger">Delete</Button>
    </>
  }
/>;
```

```vue example
<script setup lang="ts">
import { Button, PageHeader } from '@local/picoui/vue';
</script>

<template>
  <PageHeader heading="Supervisory Board" subheading="Acme AG · 9 members">
    <template #actions>
      <Button size="small">Edit</Button>
      <Button size="small" variant="danger">Delete</Button>
    </template>
  </PageHeader>
</template>
```

## Narrow

Where the line is too narrow for both, the actions wrap below the title.

```html example
<div style="width: 16rem">
  <ui-page-header heading="Supervisory Board" subheading="Acme AG · 9 members">
    <ui-button slot="actions" size="small">Edit</ui-button>
    <ui-button slot="actions" size="small" variant="danger">Delete</ui-button>
  </ui-page-header>
</div>
```

```tsx example
import { Button, PageHeader } from '@local/picoui/react';

<div style={{ width: '16rem' }}>
  <PageHeader
    heading="Supervisory Board"
    subheading="Acme AG · 9 members"
    actions={
      <>
        <Button size="small">Edit</Button>
        <Button size="small" variant="danger">Delete</Button>
      </>
    }
  />
</div>;
```

```vue example
<script setup lang="ts">
import { Button, PageHeader } from '@local/picoui/vue';
</script>

<template>
  <div style="width: 16rem">
    <PageHeader heading="Supervisory Board" subheading="Acme AG · 9 members">
      <template #actions>
        <Button size="small">Edit</Button>
        <Button size="small" variant="danger">Delete</Button>
      </template>
    </PageHeader>
  </div>
</template>
```
