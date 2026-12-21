# Popover

A surface with content of the app's at a button, opened by a click on it. Escape and a click outside close it.

## Content

The first element is the trigger, what is in `content` the popover's content: text, links, fields.

```html example
<ui-popover label="Share">
  <ui-button type="button">Share</ui-button>
  <ui-stack slot="content" gap="small" class="app-popover">
    <ui-text>Everyone with the link can read the board.</ui-text>
    <ui-text-field label="Link" value="https://example.org/boards/b1" readonly></ui-text-field>
  </ui-stack>
</ui-popover>
```

```tsx example
import { Button, Popover, Stack, Text, TextField } from 'picoui/react';

<Popover
  label="Share"
  content={
    <Stack gap="small" className="app-popover">
      <Text>Everyone with the link can read the board.</Text>
      <TextField label="Link" defaultValue="https://example.org/boards/b1" readOnly />
    </Stack>
  }
>
  <Button type="button">Share</Button>
</Popover>;
```

```vue example
<script setup lang="ts">
import { Button, Popover, Stack, Text, TextField } from 'picoui/vue';
</script>

<template>
  <Popover label="Share">
    <Button type="button">Share</Button>
    <template #content>
      <Stack gap="small" class="app-popover">
        <Text>Everyone with the link can read the board.</Text>
        <TextField label="Link" model-value="https://example.org/boards/b1" readonly />
      </Stack>
    </template>
  </Popover>
</template>
```

## Closing from inside

The app closes the popover by `open`: here "Apply" takes the filters and closes it. A field's own list in the popover
is part of it: choosing a status closes nothing.

```html example
<ui-cluster>
  <ui-popover label="Filters">
    <ui-button type="button">Filters</ui-button>
    <ui-stack slot="content" class="app-popover">
      <ui-select-field label="Status">
        <ui-option value="open">Open</ui-option>
        <ui-option value="approved">Approved</ui-option>
        <ui-option value="closed">Closed</ui-option>
      </ui-select-field>
      <ui-checkbox label="Only my boards"></ui-checkbox>
      <ui-cluster justify="end">
        <ui-button type="button" variant="primary">Apply</ui-button>
      </ui-cluster>
    </ui-stack>
  </ui-popover>
  <ui-text>No filters</ui-text>
</ui-cluster>
```

```ts example
import 'picoui/checkbox';
import 'picoui/popover';
import 'picoui/select-field';

const popover = document.querySelector('ui-popover')!;
const status = document.querySelector('ui-select-field')!;
const mine = document.querySelector('ui-checkbox')!;
const summary = document.querySelector('ui-cluster > ui-text')!;

document.querySelector('ui-button[variant="primary"]')!.addEventListener('click', () => {
  const filters = [status.selectedOptions[0]?.label, mine.checked ? 'Only my boards' : undefined];

  summary.textContent = filters.filter((filter) => filter !== undefined).join(', ') || 'No filters';
  popover.open = false;
});
```

```tsx example
import { useState } from 'react';

import { Button, Checkbox, Cluster, Popover, SelectField, Stack, Text } from 'picoui/react';

const statuses = [
  { value: 'open', label: 'Open' },
  { value: 'approved', label: 'Approved' },
  { value: 'closed', label: 'Closed' },
];

function Example() {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('');
  const [mine, setMine] = useState(false);
  const [summary, setSummary] = useState('No filters');

  const apply = () => {
    const filters = [statuses.find((each) => each.value === status)?.label, mine ? 'Only my boards' : undefined];

    setSummary(filters.filter((filter) => filter !== undefined).join(', ') || 'No filters');
    setOpen(false);
  };

  return (
    <Cluster>
      <Popover
        label="Filters"
        open={open}
        onToggle={setOpen}
        content={
          <Stack className="app-popover">
            <SelectField
              label="Status"
              options={statuses}
              value={status}
              onChange={(values) => setStatus(values[0] ?? '')}
            />
            <Checkbox label="Only my boards" checked={mine} onChange={setMine} />
            <Cluster justify="end">
              <Button type="button" variant="primary" onClick={apply}>
                Apply
              </Button>
            </Cluster>
          </Stack>
        }
      >
        <Button type="button">Filters</Button>
      </Popover>
      <Text>{summary}</Text>
    </Cluster>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, Checkbox, Cluster, Popover, SelectField, Stack, Text } from 'picoui/vue';

const statuses = [
  { value: 'open', label: 'Open' },
  { value: 'approved', label: 'Approved' },
  { value: 'closed', label: 'Closed' },
];

const open = ref(false);
const status = ref('');
const mine = ref(false);
const summary = ref('No filters');

function apply() {
  const filters = [statuses.find((each) => each.value === status.value)?.label, mine.value ? 'Only my boards' : undefined];

  summary.value = filters.filter((filter) => filter !== undefined).join(', ') || 'No filters';
  open.value = false;
}
</script>

<template>
  <Cluster>
    <Popover v-model:open="open" label="Filters">
      <Button type="button">Filters</Button>
      <template #content>
        <Stack class="app-popover">
          <SelectField v-model="status" label="Status" :options="statuses" />
          <Checkbox v-model="mine" label="Only my boards" />
          <Cluster justify="end">
            <Button type="button" variant="primary" @click="apply">Apply</Button>
          </Cluster>
        </Stack>
      </template>
    </Popover>
    <Text>{{ summary }}</Text>
  </Cluster>
</template>
```

## At the window's edge

The popover opens below its trigger, from the trigger's start edge. Where there is no room, it opens from the end edge
or above: this trigger is at the end of its row.

```html example
<ui-cluster justify="end">
  <ui-popover label="About this board">
    <ui-button type="button" variant="subtle">About</ui-button>
    <ui-stack slot="content" gap="small" class="app-popover">
      <ui-text>The supervisory board meets four times a year.</ui-text>
      <ui-text size="small">Its minutes are kept for ten years.</ui-text>
    </ui-stack>
  </ui-popover>
</ui-cluster>
```

```tsx example
import { Button, Cluster, Popover, Stack, Text } from 'picoui/react';

<Cluster justify="end">
  <Popover
    label="About this board"
    content={
      <Stack gap="small" className="app-popover">
        <Text>The supervisory board meets four times a year.</Text>
        <Text size="small">Its minutes are kept for ten years.</Text>
      </Stack>
    }
  >
    <Button type="button" variant="subtle">
      About
    </Button>
  </Popover>
</Cluster>;
```

```vue example
<script setup lang="ts">
import { Button, Cluster, Popover, Stack, Text } from 'picoui/vue';
</script>

<template>
  <Cluster justify="end">
    <Popover label="About this board">
      <Button type="button" variant="subtle">About</Button>
      <template #content>
        <Stack gap="small" class="app-popover">
          <Text>The supervisory board meets four times a year.</Text>
          <Text size="small">Its minutes are kept for ten years.</Text>
        </Stack>
      </template>
    </Popover>
  </Cluster>
</template>
```
