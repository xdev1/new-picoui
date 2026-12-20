# Layout

Six elements that place their children, without breakpoints of the screen: each follows its own width. Their gaps are steps of one
scale (`none`, `extra-small`, `small`, `medium`, `large`), in the size of the text around them.

## Stack

Its children one below the other, with an even gap; `align` puts them across (stretched by default).

```html example
<ui-stack gap="small" style="max-width: 24rem">
  <div class="app-box">Name</div>
  <div class="app-box">Address</div>
  <div class="app-box">Contact</div>
</ui-stack>
```

```tsx example
import { Stack } from 'picoui/react';

<Stack gap="small" style={{ maxWidth: '24rem' }}>
  <div className="app-box">Name</div>
  <div className="app-box">Address</div>
  <div className="app-box">Contact</div>
</Stack>;
```

```vue example
<script setup lang="ts">
import { Stack } from 'picoui/vue';
</script>

<template>
  <Stack gap="small" style="max-width: 24rem">
    <div class="app-box">Name</div>
    <div class="app-box">Address</div>
    <div class="app-box">Contact</div>
  </Stack>
</template>
```

## Cluster

Its children side by side in a row that wraps, like words: buttons, badges, tags. `justify` puts them along the row.

```html example
<ui-cluster justify="end">
  <ui-button>Cancel</ui-button>
  <ui-button>Save as draft</ui-button>
  <ui-button variant="primary">Publish</ui-button>
</ui-cluster>
```

```tsx example
import { Button, Cluster } from 'picoui/react';

<Cluster justify="end">
  <Button>Cancel</Button>
  <Button>Save as draft</Button>
  <Button variant="primary">Publish</Button>
</Cluster>;
```

```vue example
<script setup lang="ts">
import { Button, Cluster } from 'picoui/vue';
</script>

<template>
  <Cluster justify="end">
    <Button>Cancel</Button>
    <Button>Save as draft</Button>
    <Button variant="primary">Publish</Button>
  </Cluster>
</template>
```

With the gap `extra-small`, what belongs together stays close: a record's badges.

```html example
<ui-cluster gap="extra-small">
  <ui-badge tone="success">Published</ui-badge>
  <ui-badge tone="info">3 comments</ui-badge>
  <ui-badge>Version 2</ui-badge>
</ui-cluster>
```

```tsx example
import { Badge, Cluster } from 'picoui/react';

<Cluster gap="extra-small">
  <Badge tone="success">Published</Badge>
  <Badge tone="info">3 comments</Badge>
  <Badge>Version 2</Badge>
</Cluster>;
```

```vue example
<script setup lang="ts">
import { Badge, Cluster } from 'picoui/vue';
</script>

<template>
  <Cluster gap="extra-small">
    <Badge tone="success">Published</Badge>
    <Badge tone="info">3 comments</Badge>
    <Badge>Version 2</Badge>
  </Cluster>
</template>
```

## Flank

Two children side by side: the flank keeps its width (`flankWidth`, else its content's), the other one grows into the
rest. Once the other one would be narrower than `contentMinWidth` (half of the element by default), they are stacked:
make the window narrow to see it.

```html example
<ui-flank flank-width="12rem">
  <div class="app-box">Filters</div>
  <div class="app-box">The results, as wide as the room left</div>
</ui-flank>
```

```tsx example
import { Flank } from 'picoui/react';

<Flank flankWidth="12rem">
  <div className="app-box">Filters</div>
  <div className="app-box">The results, as wide as the room left</div>
</Flank>;
```

```vue example
<script setup lang="ts">
import { Flank } from 'picoui/vue';
</script>

<template>
  <Flank flank-width="12rem">
    <div class="app-box">Filters</div>
    <div class="app-box">The results, as wide as the room left</div>
  </Flank>
</template>
```

## Grid

Columns of equal width, as many as fit, each at least `minColumnWidth` wide: cards, tiles.

```html example
<ui-grid min-column-width="10rem">
  <div class="app-box">Contracts</div>
  <div class="app-box">Invoices</div>
  <div class="app-box">Reports</div>
  <div class="app-box">Templates</div>
  <div class="app-box">Archive</div>
</ui-grid>
```

```tsx example
import { Grid } from 'picoui/react';

<Grid minColumnWidth="10rem">
  <div className="app-box">Contracts</div>
  <div className="app-box">Invoices</div>
  <div className="app-box">Reports</div>
  <div className="app-box">Templates</div>
  <div className="app-box">Archive</div>
</Grid>;
```

```vue example
<script setup lang="ts">
import { Grid } from 'picoui/vue';
</script>

<template>
  <Grid min-column-width="10rem">
    <div class="app-box">Contracts</div>
    <div class="app-box">Invoices</div>
    <div class="app-box">Reports</div>
    <div class="app-box">Templates</div>
    <div class="app-box">Archive</div>
  </Grid>
</template>
```

## Columns

A fixed number of columns (12 by default), each child spanning as many as it says, from the columns' medium (36em)
and large (60em) widths on with other spans: a page's areas, a dashboard. Widen the window to see the steps.

```html example
<ui-columns>
  <ui-column span-medium="8"><div class="app-box">Main, 8 of 12 from the medium width on</div></ui-column>
  <ui-column span-medium="4"><div class="app-box">Side, 4 of 12</div></ui-column>
  <ui-column span-medium="6" span-large="4"><div class="app-box">Open tasks</div></ui-column>
  <ui-column span-medium="6" span-large="4"><div class="app-box">Meetings</div></ui-column>
  <ui-column span-large="4"><div class="app-box">Documents</div></ui-column>
</ui-columns>
```

```tsx example
import { Column, Columns } from 'picoui/react';

<Columns>
  <Column spanMedium={8}>
    <div className="app-box">Main, 8 of 12 from the medium width on</div>
  </Column>
  <Column spanMedium={4}>
    <div className="app-box">Side, 4 of 12</div>
  </Column>
  <Column spanMedium={6} spanLarge={4}>
    <div className="app-box">Open tasks</div>
  </Column>
  <Column spanMedium={6} spanLarge={4}>
    <div className="app-box">Meetings</div>
  </Column>
  <Column spanLarge={4}>
    <div className="app-box">Documents</div>
  </Column>
</Columns>;
```

```vue example
<script setup lang="ts">
import { Column, Columns } from 'picoui/vue';
</script>

<template>
  <Columns>
    <Column :span-medium="8"><div class="app-box">Main, 8 of 12 from the medium width on</div></Column>
    <Column :span-medium="4"><div class="app-box">Side, 4 of 12</div></Column>
    <Column :span-medium="6" :span-large="4"><div class="app-box">Open tasks</div></Column>
    <Column :span-medium="6" :span-large="4"><div class="app-box">Meetings</div></Column>
    <Column :span-large="4"><div class="app-box">Documents</div></Column>
  </Columns>
</template>
```

## Center

Its content in a column of at most `maxWidth`, centered: a page's content, a text that stays readable. The `gutter`
keeps a space on both sides, also when the container is narrower.

```html example
<ui-center max-width="30rem" gutter="medium">
  <ui-stack>
    <ui-heading>About the board</ui-heading>
    <ui-text>The board meets four times a year. Its members are elected for four years; the chair is chosen among them.</ui-text>
  </ui-stack>
</ui-center>
```

```tsx example
import { Center, Heading, Stack, Text } from 'picoui/react';

<Center maxWidth="30rem" gutter="medium">
  <Stack>
    <Heading>About the board</Heading>
    <Text>
      The board meets four times a year. Its members are elected for four years; the chair is chosen among them.
    </Text>
  </Stack>
</Center>;
```

```vue example
<script setup lang="ts">
import { Center, Heading, Stack, Text } from 'picoui/vue';
</script>

<template>
  <Center max-width="30rem" gutter="medium">
    <Stack>
      <Heading>About the board</Heading>
      <Text>The board meets four times a year. Its members are elected for four years; the chair is chosen among them.</Text>
    </Stack>
  </Center>
</template>
```
