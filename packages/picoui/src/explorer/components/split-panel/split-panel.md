# Split panel

Two panes with a divider between them, which the user drags.

## Two panes

`position` is the size of the first pane, in any unit; the second one has the rest. Dragging keeps the unit.

```html example
<ui-split-panel class="app-split-panel" position="30%">
  <ui-stack slot="start" gap="small" class="app-pane">
    <ui-heading level="3">Folders</ui-heading>
    <ui-text>A third of the width.</ui-text>
  </ui-stack>
  <ui-stack slot="end" gap="small" class="app-pane">
    <ui-heading level="3">Files</ui-heading>
    <ui-text>The rest of it.</ui-text>
  </ui-stack>
</ui-split-panel>
```

```tsx example
import { Heading, SplitPanel, Stack, Text } from 'picoui/react';

<SplitPanel
  className="app-split-panel"
  position="30%"
  startContent={
    <Stack gap="small" className="app-pane">
      <Heading level={3}>Folders</Heading>
      <Text>A third of the width.</Text>
    </Stack>
  }
  endContent={
    <Stack gap="small" className="app-pane">
      <Heading level={3}>Files</Heading>
      <Text>The rest of it.</Text>
    </Stack>
  }
/>;
```

```vue example
<script setup lang="ts">
import { Heading, SplitPanel, Stack, Text } from 'picoui/vue';
</script>

<template>
  <SplitPanel class="app-split-panel" position="30%">
    <template #start>
      <Stack gap="small" class="app-pane">
        <Heading :level="3">Folders</Heading>
        <Text>A third of the width.</Text>
      </Stack>
    </template>
    <template #end>
      <Stack gap="small" class="app-pane">
        <Heading :level="3">Files</Heading>
        <Text>The rest of it.</Text>
      </Stack>
    </template>
  </SplitPanel>
</template>
```

## Limits

`min` and `max` are the limits of the sized pane: here it is never narrower than `8em`, and never more than 60% of the width.

```html example
<ui-split-panel class="app-split-panel" position="12em" min="8em" max="60%">
  <ui-stack slot="start" gap="small" class="app-pane">
    <ui-heading level="3">Folders</ui-heading>
    <ui-text>Between 8em and 60%.</ui-text>
  </ui-stack>
  <ui-stack slot="end" gap="small" class="app-pane">
    <ui-heading level="3">Files</ui-heading>
    <ui-text>The rest of the width.</ui-text>
  </ui-stack>
</ui-split-panel>
```

```tsx example
import { Heading, SplitPanel, Stack, Text } from 'picoui/react';

<SplitPanel
  className="app-split-panel"
  position="12em"
  min="8em"
  max="60%"
  startContent={
    <Stack gap="small" className="app-pane">
      <Heading level={3}>Folders</Heading>
      <Text>Between 8em and 60%.</Text>
    </Stack>
  }
  endContent={
    <Stack gap="small" className="app-pane">
      <Heading level={3}>Files</Heading>
      <Text>The rest of the width.</Text>
    </Stack>
  }
/>;
```

```vue example
<script setup lang="ts">
import { Heading, SplitPanel, Stack, Text } from 'picoui/vue';
</script>

<template>
  <SplitPanel class="app-split-panel" position="12em" min="8em" max="60%">
    <template #start>
      <Stack gap="small" class="app-pane">
        <Heading :level="3">Folders</Heading>
        <Text>Between 8em and 60%.</Text>
      </Stack>
    </template>
    <template #end>
      <Stack gap="small" class="app-pane">
        <Heading :level="3">Files</Heading>
        <Text>The rest of the width.</Text>
      </Stack>
    </template>
  </SplitPanel>
</template>
```

## The end pane

With `primary="end"` the second pane has the `position`'s size, and keeps it when the window changes: a panel of details beside the content.

```html example
<ui-split-panel class="app-split-panel" primary="end" position="14em" min="10em">
  <ui-stack slot="start" gap="small" class="app-pane">
    <ui-heading level="3">Files</ui-heading>
    <ui-text>The rest of the width.</ui-text>
  </ui-stack>
  <ui-stack slot="end" gap="small" class="app-pane">
    <ui-heading level="3">Details</ui-heading>
    <ui-text>Always 14em wide, until it is dragged.</ui-text>
  </ui-stack>
</ui-split-panel>
```

```tsx example
import { Heading, SplitPanel, Stack, Text } from 'picoui/react';

<SplitPanel
  className="app-split-panel"
  primary="end"
  position="14em"
  min="10em"
  startContent={
    <Stack gap="small" className="app-pane">
      <Heading level={3}>Files</Heading>
      <Text>The rest of the width.</Text>
    </Stack>
  }
  endContent={
    <Stack gap="small" className="app-pane">
      <Heading level={3}>Details</Heading>
      <Text>Always 14em wide, until it is dragged.</Text>
    </Stack>
  }
/>;
```

```vue example
<script setup lang="ts">
import { Heading, SplitPanel, Stack, Text } from 'picoui/vue';
</script>

<template>
  <SplitPanel class="app-split-panel" primary="end" position="14em" min="10em">
    <template #start>
      <Stack gap="small" class="app-pane">
        <Heading :level="3">Files</Heading>
        <Text>The rest of the width.</Text>
      </Stack>
    </template>
    <template #end>
      <Stack gap="small" class="app-pane">
        <Heading :level="3">Details</Heading>
        <Text>Always 14em wide, until it is dragged.</Text>
      </Stack>
    </template>
  </SplitPanel>
</template>
```

## Vertical

One pane above the other; the divider is dragged up and down.

```html example
<ui-split-panel class="app-split-panel" orientation="vertical" position="40%">
  <ui-stack slot="start" gap="small" class="app-pane">
    <ui-heading level="3">Messages</ui-heading>
    <ui-text>The upper pane.</ui-text>
  </ui-stack>
  <ui-stack slot="end" gap="small" class="app-pane">
    <ui-heading level="3">Preview</ui-heading>
    <ui-text>The lower pane.</ui-text>
  </ui-stack>
</ui-split-panel>
```

```tsx example
import { Heading, SplitPanel, Stack, Text } from 'picoui/react';

<SplitPanel
  className="app-split-panel"
  orientation="vertical"
  position="40%"
  startContent={
    <Stack gap="small" className="app-pane">
      <Heading level={3}>Messages</Heading>
      <Text>The upper pane.</Text>
    </Stack>
  }
  endContent={
    <Stack gap="small" className="app-pane">
      <Heading level={3}>Preview</Heading>
      <Text>The lower pane.</Text>
    </Stack>
  }
/>;
```

```vue example
<script setup lang="ts">
import { Heading, SplitPanel, Stack, Text } from 'picoui/vue';
</script>

<template>
  <SplitPanel class="app-split-panel" orientation="vertical" position="40%">
    <template #start>
      <Stack gap="small" class="app-pane">
        <Heading :level="3">Messages</Heading>
        <Text>The upper pane.</Text>
      </Stack>
    </template>
    <template #end>
      <Stack gap="small" class="app-pane">
        <Heading :level="3">Preview</Heading>
        <Text>The lower pane.</Text>
      </Stack>
    </template>
  </SplitPanel>
</template>
```

## Fixed

A `disabled` split panel is only two panes with a line between them.

```html example
<ui-split-panel class="app-split-panel" position="12em" disabled>
  <ui-stack slot="start" gap="small" class="app-pane">
    <ui-heading level="3">Folders</ui-heading>
    <ui-text>12em wide.</ui-text>
  </ui-stack>
  <ui-stack slot="end" gap="small" class="app-pane">
    <ui-heading level="3">Files</ui-heading>
    <ui-text>The rest of the width.</ui-text>
  </ui-stack>
</ui-split-panel>
```

```tsx example
import { Heading, SplitPanel, Stack, Text } from 'picoui/react';

<SplitPanel
  className="app-split-panel"
  position="12em"
  disabled
  startContent={
    <Stack gap="small" className="app-pane">
      <Heading level={3}>Folders</Heading>
      <Text>12em wide.</Text>
    </Stack>
  }
  endContent={
    <Stack gap="small" className="app-pane">
      <Heading level={3}>Files</Heading>
      <Text>The rest of the width.</Text>
    </Stack>
  }
/>;
```

```vue example
<script setup lang="ts">
import { Heading, SplitPanel, Stack, Text } from 'picoui/vue';
</script>

<template>
  <SplitPanel class="app-split-panel" position="12em" disabled>
    <template #start>
      <Stack gap="small" class="app-pane">
        <Heading :level="3">Folders</Heading>
        <Text>12em wide.</Text>
      </Stack>
    </template>
    <template #end>
      <Stack gap="small" class="app-pane">
        <Heading :level="3">Files</Heading>
        <Text>The rest of the width.</Text>
      </Stack>
    </template>
  </SplitPanel>
</template>
```

## The position

`input` tells each step of a move, `change` its end: an app keeps the position then, and sets it the next time. A
double click on the divider puts it back to the position the app set.

```html example
<ui-stack gap="small">
  <ui-split-panel class="app-split-panel" position="12em" min="6em">
    <ui-stack slot="start" gap="small" class="app-pane">
      <ui-heading level="3">Folders</ui-heading>
      <ui-text>Drag the line.</ui-text>
    </ui-stack>
    <ui-stack slot="end" gap="small" class="app-pane">
      <ui-heading level="3">Files</ui-heading>
      <ui-text>The rest of the width.</ui-text>
    </ui-stack>
  </ui-split-panel>
  <ui-text class="app-position">Position: 12em</ui-text>
</ui-stack>
```

```ts example
import 'picoui/split-panel';

const panel = document.querySelector('ui-split-panel')!;
const text = document.querySelector('.app-position')!;

panel.addEventListener('input', () => {
  text.textContent = `Position: ${panel.position}`;
});

panel.addEventListener('change', () => {
  text.textContent = `Position: ${panel.position} (to keep)`;
});
```

```tsx example
import { useState } from 'react';

import { Heading, SplitPanel, Stack, Text } from 'picoui/react';

function Example() {
  const [position, setPosition] = useState('12em');
  const [kept, setKept] = useState(false);

  return (
    <Stack gap="small">
      <SplitPanel
        className="app-split-panel"
        position={position}
        min="6em"
        onInput={(position) => {
          setPosition(position);
          setKept(false);
        }}
        onChange={() => setKept(true)}
        startContent={
          <Stack gap="small" className="app-pane">
            <Heading level={3}>Folders</Heading>
            <Text>Drag the line.</Text>
          </Stack>
        }
        endContent={
          <Stack gap="small" className="app-pane">
            <Heading level={3}>Files</Heading>
            <Text>The rest of the width.</Text>
          </Stack>
        }
      />
      <Text>
        Position: {position}
        {kept ? ' (to keep)' : ''}
      </Text>
    </Stack>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Heading, SplitPanel, Stack, Text } from 'picoui/vue';

const position = ref('12em');
const kept = ref(false);
</script>

<template>
  <Stack gap="small">
    <SplitPanel
      v-model:position="position"
      class="app-split-panel"
      min="6em"
      @update:position="kept = false"
      @change="kept = true"
    >
      <template #start>
        <Stack gap="small" class="app-pane">
          <Heading :level="3">Folders</Heading>
          <Text>Drag the line.</Text>
        </Stack>
      </template>
      <template #end>
        <Stack gap="small" class="app-pane">
          <Heading :level="3">Files</Heading>
          <Text>The rest of the width.</Text>
        </Stack>
      </template>
    </SplitPanel>
    <Text>Position: {{ position }}{{ kept ? ' (to keep)' : '' }}</Text>
  </Stack>
</template>
```

## A narrow place

Below the width of `single-below` only one pane shows, the one `shown` names; the app switches it. This panel is
narrower than its `30em`.

```html example
<ui-split-panel class="app-split-panel app-split-panel--narrow" position="12em" single-below="30em" shown="start">
  <ui-stack slot="start" gap="small" class="app-pane">
    <ui-heading level="3">Folders</ui-heading>
    <ui-button type="button" class="app-open">Open "Invoices"</ui-button>
  </ui-stack>
  <ui-stack slot="end" gap="small" class="app-pane">
    <ui-heading level="3">Invoices</ui-heading>
    <ui-button type="button" class="app-back">Back to the folders</ui-button>
  </ui-stack>
</ui-split-panel>
```

```ts example
import 'picoui/button';
import 'picoui/split-panel';

const panel = document.querySelector('ui-split-panel')!;

document.querySelector('.app-open')!.addEventListener('click', () => {
  panel.shown = 'end';
});

document.querySelector('.app-back')!.addEventListener('click', () => {
  panel.shown = 'start';
});
```

```tsx example
import { useState } from 'react';

import { Button, Heading, SplitPanel, Stack } from 'picoui/react';

function Example() {
  const [shown, setShown] = useState<'start' | 'end'>('start');

  return (
    <SplitPanel
      className="app-split-panel app-split-panel--narrow"
      position="12em"
      singleBelow="30em"
      shown={shown}
      startContent={
        <Stack gap="small" className="app-pane">
          <Heading level={3}>Folders</Heading>
          <Button type="button" onClick={() => setShown('end')}>Open "Invoices"</Button>
        </Stack>
      }
      endContent={
        <Stack gap="small" className="app-pane">
          <Heading level={3}>Invoices</Heading>
          <Button type="button" onClick={() => setShown('start')}>Back to the folders</Button>
        </Stack>
      }
    />
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, Heading, SplitPanel, Stack } from 'picoui/vue';

const shown = ref<'start' | 'end'>('start');
</script>

<template>
  <SplitPanel class="app-split-panel app-split-panel--narrow" position="12em" single-below="30em" :shown="shown">
    <template #start>
      <Stack gap="small" class="app-pane">
        <Heading :level="3">Folders</Heading>
        <Button type="button" @click="shown = 'end'">Open "Invoices"</Button>
      </Stack>
    </template>
    <template #end>
      <Stack gap="small" class="app-pane">
        <Heading :level="3">Invoices</Heading>
        <Button type="button" @click="shown = 'start'">Back to the folders</Button>
      </Stack>
    </template>
  </SplitPanel>
</template>
```
