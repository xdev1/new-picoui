# Card button

A card that is one button: an icon, a title and a description. A click leads somewhere, or is the app's.

## Icons

The icon is the app's, in the slot `icon`. Without one, the card button shows the initials of its heading.

```html example
<ui-grid min-column-width="15em">
  <ui-card-button heading="Members" description="Add people and set their roles.">
    <svg slot="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="4" /><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" /></svg>
  </ui-card-button>
  <ui-card-button heading="Audit log" description="Who changed what, and when."></ui-card-button>
</ui-grid>
```

```tsx example
import { Grid, CardButton } from 'picoui/react';

<Grid minColumnWidth="15em">
  <CardButton
    heading="Members"
    description="Add people and set their roles."
    icon={
      <svg
        className="app-card-button-icon"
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
  <CardButton heading="Audit log" description="Who changed what, and when." />
</Grid>;
```

```vue example
<script setup lang="ts">
import { Grid, CardButton } from 'picoui/vue';
</script>

<template>
  <Grid min-column-width="15em">
    <CardButton heading="Members" description="Add people and set their roles.">
      <template #icon>
        <svg class="app-card-button-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="4" /><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" /></svg>
      </template>
    </CardButton>
    <CardButton heading="Audit log" description="Who changed what, and when." />
  </Grid>
</template>
```

## Badges

What is at the end of the title's line, e.g. a count in a badge. Only to look at: the whole card button is one button.

```html example
<ui-grid min-column-width="15em">
  <ui-card-button heading="Invoices" description="Open and paid invoices of this year.">
    <ui-badge slot="end" tone="warning">2 open</ui-badge>
  </ui-card-button>
  <ui-card-button heading="Plan" description="What the workspace may use.">
    <ui-badge slot="end" appearance="tinted" tone="info">Team</ui-badge>
  </ui-card-button>
</ui-grid>
```

```tsx example
import { Badge, Grid, CardButton } from 'picoui/react';

<Grid minColumnWidth="15em">
  <CardButton
    heading="Invoices"
    description="Open and paid invoices of this year."
    endContent={<Badge tone="warning">2 open</Badge>}
  />
  <CardButton
    heading="Plan"
    description="What the workspace may use."
    endContent={<Badge appearance="tinted" tone="info">Team</Badge>}
  />
</Grid>;
```

```vue example
<script setup lang="ts">
import { Badge, Grid, CardButton } from 'picoui/vue';
</script>

<template>
  <Grid min-column-width="15em">
    <CardButton heading="Invoices" description="Open and paid invoices of this year.">
      <template #end>
        <Badge tone="warning">2 open</Badge>
      </template>
    </CardButton>
    <CardButton heading="Plan" description="What the workspace may use.">
      <template #end>
        <Badge appearance="tinted" tone="info">Team</Badge>
      </template>
    </CardButton>
  </Grid>
</template>
```

## Router

A click on a card button with an `href` fires `navigate` before the page is opened. An app's router cancels it and navigates
itself, so the page is not loaded again.

```html example
<ui-stack gap="small">
  <ui-grid min-column-width="15em">
    <ui-card-button heading="Members" description="Add people and set their roles." href="/admin/members"></ui-card-button>
    <ui-card-button heading="Groups" description="Say who an app is for." href="/admin/groups"></ui-card-button>
  </ui-grid>
  <ui-text size="small" class="app-result">The router went nowhere yet.</ui-text>
</ui-stack>
```

```ts example
import 'picoui/grid';
import 'picoui/stack';
import 'picoui/text';
import 'picoui/card-button';

const result = document.querySelector('.app-result')!;

for (const cardButton of document.querySelectorAll('ui-card-button')) {
  cardButton.addEventListener('navigate', (event) => {
    event.preventDefault();
    result.textContent = `The router went to ${event.detail.href}.`;
  });
}
```

```tsx example
import { useState } from 'react';

import { Grid, Stack, Text, CardButton } from 'picoui/react';

function Example() {
  const [href, setHref] = useState('');

  return (
    <Stack gap="small">
      <Grid minColumnWidth="15em">
        <CardButton
          heading="Members"
          description="Add people and set their roles."
          href="/admin/members"
          onNavigate={setHref}
        />
        <CardButton heading="Groups" description="Say who an app is for." href="/admin/groups" onNavigate={setHref} />
      </Grid>
      <Text size="small">{href === '' ? 'The router went nowhere yet.' : `The router went to ${href}.`}</Text>
    </Stack>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Grid, Stack, Text, CardButton } from 'picoui/vue';

const href = ref('');

function navigate(to: string) {
  href.value = to;
}
</script>

<template>
  <Stack gap="small">
    <Grid min-column-width="15em">
      <CardButton
        heading="Members"
        description="Add people and set their roles."
        href="/admin/members"
        @navigate="navigate"
      />
      <CardButton heading="Groups" description="Say who an app is for." href="/admin/groups" @navigate="navigate" />
    </Grid>
    <Text size="small">{{ href === '' ? 'The router went nowhere yet.' : `The router went to ${href}.` }}</Text>
  </Stack>
</template>
```

## Actions

Without an `href` a card button is a plain button: the app listens to its click.

```html example
<ui-stack gap="small">
  <ui-grid min-column-width="15em">
    <ui-card-button heading="Empty board" description="Start with nothing on it."></ui-card-button>
    <ui-card-button heading="From a template" description="Lists and labels as in another board."></ui-card-button>
  </ui-grid>
  <ui-text size="small" class="app-result">Nothing chosen yet.</ui-text>
</ui-stack>
```

```ts example
import 'picoui/grid';
import 'picoui/stack';
import 'picoui/text';
import 'picoui/card-button';

const result = document.querySelector('.app-result')!;

for (const cardButton of document.querySelectorAll('ui-card-button')) {
  cardButton.addEventListener('click', () => {
    result.textContent = `Chosen: ${cardButton.heading}.`;
  });
}
```

```tsx example
import { useState } from 'react';

import { Grid, Stack, Text, CardButton } from 'picoui/react';

function Example() {
  const [chosen, setChosen] = useState('');

  return (
    <Stack gap="small">
      <Grid minColumnWidth="15em">
        <CardButton
          heading="Empty board"
          description="Start with nothing on it."
          onClick={() => setChosen('Empty board')}
        />
        <CardButton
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

import { Grid, Stack, Text, CardButton } from 'picoui/vue';

const chosen = ref('');
</script>

<template>
  <Stack gap="small">
    <Grid min-column-width="15em">
      <CardButton heading="Empty board" description="Start with nothing on it." @click="chosen = 'Empty board'" />
      <CardButton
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

A disabled card button is dimmed, and takes no click and no focus.

```html example
<ui-grid min-column-width="15em">
  <ui-card-button heading="Members" description="Add people and set their roles."></ui-card-button>
  <ui-card-button heading="Billing" description="Only for the workspace's owner." disabled></ui-card-button>
</ui-grid>
```

```tsx example
import { Grid, CardButton } from 'picoui/react';

<Grid minColumnWidth="15em">
  <CardButton heading="Members" description="Add people and set their roles." />
  <CardButton heading="Billing" description="Only for the workspace's owner." disabled />
</Grid>;
```

```vue example
<script setup lang="ts">
import { Grid, CardButton } from 'picoui/vue';
</script>

<template>
  <Grid min-column-width="15em">
    <CardButton heading="Members" description="Add people and set their roles." />
    <CardButton heading="Billing" description="Only for the workspace's owner." disabled />
  </Grid>
</template>
```
