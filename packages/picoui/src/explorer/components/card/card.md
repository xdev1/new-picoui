# Card

A surface with a frame for content that belongs together, with a heading, actions and a footer where needed.

## Content

Without anything else a card is only its surface: the content is the app's, here a text.

```html example
<ui-card style="max-width: 24rem">
  <ui-text>The supervisory board meets four times a year. Its next meeting is on December 14.</ui-text>
</ui-card>
```

```tsx example
import { Card, Text } from 'picoui/react';

<Card style={{ maxWidth: '24rem' }}>
  <Text>The supervisory board meets four times a year. Its next meeting is on December 14.</Text>
</Card>;
```

```vue example
<script setup lang="ts">
import { Card, Text } from 'picoui/vue';
</script>

<template>
  <Card style="max-width: 24rem">
    <Text>The supervisory board meets four times a year. Its next meeting is on December 14.</Text>
  </Card>
</template>
```

## Heading and actions

`heading` is the card's title, and its name for assistive tech. The actions are at the end of the header: a small
button, a badge.

```html example
<ui-card heading="Next meetings" style="max-width: 24rem">
  <ui-badge slot="actions">2</ui-badge>
  <ui-button slot="actions" type="button" variant="subtle" size="small">Plan</ui-button>
  <ui-stack gap="small">
    <ui-text>December 14: Supervisory Board</ui-text>
    <ui-text>December 18: Audit Committee</ui-text>
  </ui-stack>
</ui-card>
```

```tsx example
import { Badge, Button, Card, Stack, Text } from 'picoui/react';

<Card
  heading="Next meetings"
  style={{ maxWidth: '24rem' }}
  actions={
    <>
      <Badge>2</Badge>
      <Button type="button" variant="subtle" size="small">Plan</Button>
    </>
  }
>
  <Stack gap="small">
    <Text>December 14: Supervisory Board</Text>
    <Text>December 18: Audit Committee</Text>
  </Stack>
</Card>;
```

```vue example
<script setup lang="ts">
import { Badge, Button, Card, Stack, Text } from 'picoui/vue';
</script>

<template>
  <Card heading="Next meetings" style="max-width: 24rem">
    <template #actions>
      <Badge>2</Badge>
      <Button type="button" variant="subtle" size="small">Plan</Button>
    </template>
    <Stack gap="small">
      <Text>December 14: Supervisory Board</Text>
      <Text>December 18: Audit Committee</Text>
    </Stack>
  </Card>
</template>
```

## Footer

The footer is below the content, after a line: what leads on from the card.

```html example
<ui-card heading="Next meetings" style="max-width: 24rem">
  <ui-stack gap="small">
    <ui-text>December 14: Supervisory Board</ui-text>
    <ui-text>December 18: Audit Committee</ui-text>
  </ui-stack>
  <ui-link slot="footer" href="#card/footer">All meetings</ui-link>
</ui-card>
```

```tsx example
import { Card, Link, Stack, Text } from 'picoui/react';

<Card
  heading="Next meetings"
  style={{ maxWidth: '24rem' }}
  footer={<Link href="#card/footer">All meetings</Link>}
>
  <Stack gap="small">
    <Text>December 14: Supervisory Board</Text>
    <Text>December 18: Audit Committee</Text>
  </Stack>
</Card>;
```

```vue example
<script setup lang="ts">
import { Card, Link, Stack, Text } from 'picoui/vue';
</script>

<template>
  <Card heading="Next meetings" style="max-width: 24rem">
    <Stack gap="small">
      <Text>December 14: Supervisory Board</Text>
      <Text>December 18: Audit Committee</Text>
    </Stack>
    <template #footer>
      <Link href="#card/footer">All meetings</Link>
    </template>
  </Card>
</template>
```

## In a grid

Cards in a row of a grid are as high as the highest one.

```html example
<ui-grid min-column-width="14em">
  <ui-card heading="Boards"><ui-text>6 boards and committees</ui-text></ui-card>
  <ui-card heading="Meetings"><ui-text>18 planned, 57 in all. The next one is on December 14.</ui-text></ui-card>
  <ui-card heading="Members"><ui-text>28 people</ui-text></ui-card>
</ui-grid>
```

```tsx example
import { Card, Grid, Text } from 'picoui/react';

<Grid minColumnWidth="14em">
  <Card heading="Boards">
    <Text>6 boards and committees</Text>
  </Card>
  <Card heading="Meetings">
    <Text>18 planned, 57 in all. The next one is on December 14.</Text>
  </Card>
  <Card heading="Members">
    <Text>28 people</Text>
  </Card>
</Grid>;
```

```vue example
<script setup lang="ts">
import { Card, Grid, Text } from 'picoui/vue';
</script>

<template>
  <Grid min-column-width="14em">
    <Card heading="Boards"><Text>6 boards and committees</Text></Card>
    <Card heading="Meetings"><Text>18 planned, 57 in all. The next one is on December 14.</Text></Card>
    <Card heading="Members"><Text>28 people</Text></Card>
  </Grid>
</template>
```
