# Tile

A card that is one button: an icon, a title and a description. A click leads somewhere, or is the app's.

## Icons

The icon is the app's, in the slot `icon`. Without one, the tile shows the initials of its heading.

```html example
<ui-grid min-column-width="15em">
  <ui-tile heading="Members" description="Add people and set their roles.">
    <svg slot="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="4" /><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" /></svg>
  </ui-tile>
  <ui-tile heading="Audit log" description="Who changed what, and when."></ui-tile>
</ui-grid>
```

```tsx example
import { Grid, Tile } from 'picoui/react';

<Grid minColumnWidth="15em">
  <Tile
    heading="Members"
    description="Add people and set their roles."
    icon={
      <svg
        className="app-tile-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="7" r="4" />
        <path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" />
      </svg>
    }
  />
  <Tile heading="Audit log" description="Who changed what, and when." />
</Grid>;
```

```vue example
<script setup lang="ts">
import { Grid, Tile } from 'picoui/vue';
</script>

<template>
  <Grid min-column-width="15em">
    <Tile heading="Members" description="Add people and set their roles.">
      <template #icon>
        <svg class="app-tile-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="4" /><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" /></svg>
      </template>
    </Tile>
    <Tile heading="Audit log" description="Who changed what, and when." />
  </Grid>
</template>
```

## Badges

What is at the end of the title's line, e.g. a count in a badge. Only to look at: the whole tile is one button.

```html example
<ui-grid min-column-width="15em">
  <ui-tile heading="Invoices" description="Open and paid invoices of this year.">
    <ui-badge slot="end" tone="warning">2 open</ui-badge>
  </ui-tile>
  <ui-tile heading="Plan" description="What the workspace may use.">
    <ui-badge slot="end" appearance="tinted" tone="info">Team</ui-badge>
  </ui-tile>
</ui-grid>
```

```tsx example
import { Badge, Grid, Tile } from 'picoui/react';

<Grid minColumnWidth="15em">
  <Tile
    heading="Invoices"
    description="Open and paid invoices of this year."
    end={<Badge tone="warning">2 open</Badge>}
  />
  <Tile
    heading="Plan"
    description="What the workspace may use."
    end={<Badge appearance="tinted" tone="info">Team</Badge>}
  />
</Grid>;
```

```vue example
<script setup lang="ts">
import { Badge, Grid, Tile } from 'picoui/vue';
</script>

<template>
  <Grid min-column-width="15em">
    <Tile heading="Invoices" description="Open and paid invoices of this year.">
      <template #end>
        <Badge tone="warning">2 open</Badge>
      </template>
    </Tile>
    <Tile heading="Plan" description="What the workspace may use.">
      <template #end>
        <Badge appearance="tinted" tone="info">Team</Badge>
      </template>
    </Tile>
  </Grid>
</template>
```

## Router

A click on a tile with an `href` fires `navigate` before the page is opened. An app's router cancels it and navigates
itself, so the page is not loaded again.

```html example
<ui-stack gap="small">
  <ui-grid min-column-width="15em">
    <ui-tile heading="Members" description="Add people and set their roles." href="/admin/members"></ui-tile>
    <ui-tile heading="Groups" description="Say who an app is for." href="/admin/groups"></ui-tile>
  </ui-grid>
  <ui-text size="small" class="app-result">The router went nowhere yet.</ui-text>
</ui-stack>
```

```ts example
import 'picoui/grid';
import 'picoui/stack';
import 'picoui/text';
import 'picoui/tile';

const result = document.querySelector('.app-result')!;

for (const tile of document.querySelectorAll('ui-tile')) {
  tile.addEventListener('navigate', (event) => {
    event.preventDefault();
    result.textContent = `The router went to ${event.detail.href}.`;
  });
}
```

```tsx example
import { useState } from 'react';

import { Grid, Stack, Text, Tile } from 'picoui/react';

function Example() {
  const [href, setHref] = useState('');

  return (
    <Stack gap="small">
      <Grid minColumnWidth="15em">
        <Tile
          heading="Members"
          description="Add people and set their roles."
          href="/admin/members"
          onNavigate={setHref}
        />
        <Tile heading="Groups" description="Say who an app is for." href="/admin/groups" onNavigate={setHref} />
      </Grid>
      <Text size="small">{href === '' ? 'The router went nowhere yet.' : `The router went to ${href}.`}</Text>
    </Stack>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Grid, Stack, Text, Tile } from 'picoui/vue';

const href = ref('');

function navigate(to: string) {
  href.value = to;
}
</script>

<template>
  <Stack gap="small">
    <Grid min-column-width="15em">
      <Tile
        heading="Members"
        description="Add people and set their roles."
        href="/admin/members"
        @navigate="navigate"
      />
      <Tile heading="Groups" description="Say who an app is for." href="/admin/groups" @navigate="navigate" />
    </Grid>
    <Text size="small">{{ href === '' ? 'The router went nowhere yet.' : `The router went to ${href}.` }}</Text>
  </Stack>
</template>
```

## Actions

Without an `href` a tile is a plain button: the app listens to its click.

```html example
<ui-stack gap="small">
  <ui-grid min-column-width="15em">
    <ui-tile heading="Empty board" description="Start with nothing on it."></ui-tile>
    <ui-tile heading="From a template" description="Lists and labels as in another board."></ui-tile>
  </ui-grid>
  <ui-text size="small" class="app-result">Nothing chosen yet.</ui-text>
</ui-stack>
```

```ts example
import 'picoui/grid';
import 'picoui/stack';
import 'picoui/text';
import 'picoui/tile';

const result = document.querySelector('.app-result')!;

for (const tile of document.querySelectorAll('ui-tile')) {
  tile.addEventListener('click', () => {
    result.textContent = `Chosen: ${tile.heading}.`;
  });
}
```

```tsx example
import { useState } from 'react';

import { Grid, Stack, Text, Tile } from 'picoui/react';

function Example() {
  const [chosen, setChosen] = useState('');

  return (
    <Stack gap="small">
      <Grid minColumnWidth="15em">
        <Tile
          heading="Empty board"
          description="Start with nothing on it."
          onClick={() => setChosen('Empty board')}
        />
        <Tile
          heading="From a template"
          description="Lists and labels as in another board."
          onClick={() => setChosen('From a template')}
        />
      </Grid>
      <Text size="small">{chosen === '' ? 'Nothing chosen yet.' : `Chosen: ${chosen}.`}</Text>
    </Stack>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Grid, Stack, Text, Tile } from 'picoui/vue';

const chosen = ref('');
</script>

<template>
  <Stack gap="small">
    <Grid min-column-width="15em">
      <Tile heading="Empty board" description="Start with nothing on it." @click="chosen = 'Empty board'" />
      <Tile
        heading="From a template"
        description="Lists and labels as in another board."
        @click="chosen = 'From a template'"
      />
    </Grid>
    <Text size="small">{{ chosen === '' ? 'Nothing chosen yet.' : `Chosen: ${chosen}.` }}</Text>
  </Stack>
</template>
```

## Disabled

A disabled tile is dimmed, and takes no click and no focus.

```html example
<ui-grid min-column-width="15em">
  <ui-tile heading="Members" description="Add people and set their roles."></ui-tile>
  <ui-tile heading="Billing" description="Only for the workspace's owner." disabled></ui-tile>
</ui-grid>
```

```tsx example
import { Grid, Tile } from 'picoui/react';

<Grid minColumnWidth="15em">
  <Tile heading="Members" description="Add people and set their roles." />
  <Tile heading="Billing" description="Only for the workspace's owner." disabled />
</Grid>;
```

```vue example
<script setup lang="ts">
import { Grid, Tile } from 'picoui/vue';
</script>

<template>
  <Grid min-column-width="15em">
    <Tile heading="Members" description="Add people and set their roles." />
    <Tile heading="Billing" description="Only for the workspace's owner." disabled />
  </Grid>
</template>
```
