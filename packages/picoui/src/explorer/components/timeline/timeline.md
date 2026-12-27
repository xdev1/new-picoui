# Timeline

What happened, entry by entry, each a marker on one line from top to bottom. Only a display.

## Entries

An entry has a `heading` and, as its content, anything more. The entries show in the order they are given.

```html example
<ui-timeline label="History">
  <ui-timeline-item heading="Order placed">Three items, paid by card.</ui-timeline-item>
  <ui-timeline-item heading="Order packed">In the warehouse in Hamburg.</ui-timeline-item>
  <ui-timeline-item heading="Order shipped">Handed to the carrier.</ui-timeline-item>
</ui-timeline>
```

```tsx example
import { Timeline, TimelineItem } from 'picoui/react';

<Timeline label="History">
  <TimelineItem heading="Order placed">Three items, paid by card.</TimelineItem>
  <TimelineItem heading="Order packed">In the warehouse in Hamburg.</TimelineItem>
  <TimelineItem heading="Order shipped">Handed to the carrier.</TimelineItem>
</Timeline>;
```

```vue example
<script setup lang="ts">
import { Timeline, TimelineItem } from 'picoui/vue';
</script>

<template>
  <Timeline label="History">
    <TimelineItem heading="Order placed">Three items, paid by card.</TimelineItem>
    <TimelineItem heading="Order packed">In the warehouse in Hamburg.</TimelineItem>
    <TimelineItem heading="Order shipped">Handed to the carrier.</TimelineItem>
  </Timeline>
</template>
```

## Time

The `time` says when it was, in the app's words: a date, a time, or how long ago.

```html example
<ui-timeline label="History">
  <ui-timeline-item heading="Order placed" time="Dec 21, 9:12 AM">Three items, paid by card.</ui-timeline-item>
  <ui-timeline-item heading="Order packed" time="Yesterday"></ui-timeline-item>
  <ui-timeline-item heading="Order shipped" time="2 hours ago">Handed to the carrier.</ui-timeline-item>
</ui-timeline>
```

```tsx example
import { Timeline, TimelineItem } from 'picoui/react';

<Timeline label="History">
  <TimelineItem heading="Order placed" time="Dec 21, 9:12 AM">Three items, paid by card.</TimelineItem>
  <TimelineItem heading="Order packed" time="Yesterday" />
  <TimelineItem heading="Order shipped" time="2 hours ago">Handed to the carrier.</TimelineItem>
</Timeline>;
```

```vue example
<script setup lang="ts">
import { Timeline, TimelineItem } from 'picoui/vue';
</script>

<template>
  <Timeline label="History">
    <TimelineItem heading="Order placed" time="Dec 21, 9:12 AM">Three items, paid by card.</TimelineItem>
    <TimelineItem heading="Order packed" time="Yesterday" />
    <TimelineItem heading="Order shipped" time="2 hours ago">Handed to the carrier.</TimelineItem>
  </Timeline>
</template>
```

## Tones

The `tone` is the marker's color: `neutral` (the default), `info`, `success`, `warning` or `danger`. The text says what
it means.

```html example
<ui-timeline label="History">
  <ui-timeline-item heading="Build started" time="10:02"></ui-timeline-item>
  <ui-timeline-item heading="Tests running" time="10:03" tone="info"></ui-timeline-item>
  <ui-timeline-item heading="Tests passed" time="10:09" tone="success"></ui-timeline-item>
  <ui-timeline-item heading="Slow deploy" time="10:15" tone="warning">It took four minutes.</ui-timeline-item>
  <ui-timeline-item heading="Health check failed" time="10:16" tone="danger">The service did not answer.</ui-timeline-item>
</ui-timeline>
```

```tsx example
import { Timeline, TimelineItem } from 'picoui/react';

<Timeline label="History">
  <TimelineItem heading="Build started" time="10:02" />
  <TimelineItem heading="Tests running" time="10:03" tone="info" />
  <TimelineItem heading="Tests passed" time="10:09" tone="success" />
  <TimelineItem heading="Slow deploy" time="10:15" tone="warning">It took four minutes.</TimelineItem>
  <TimelineItem heading="Health check failed" time="10:16" tone="danger">The service did not answer.</TimelineItem>
</Timeline>;
```

```vue example
<script setup lang="ts">
import { Timeline, TimelineItem } from 'picoui/vue';
</script>

<template>
  <Timeline label="History">
    <TimelineItem heading="Build started" time="10:02" />
    <TimelineItem heading="Tests running" time="10:03" tone="info" />
    <TimelineItem heading="Tests passed" time="10:09" tone="success" />
    <TimelineItem heading="Slow deploy" time="10:15" tone="warning">It took four minutes.</TimelineItem>
    <TimelineItem heading="Health check failed" time="10:16" tone="danger">The service did not answer.</TimelineItem>
  </Timeline>
</template>
```

## Icons

An icon in an entry makes its marker larger. The other entries keep their dot, on the same line.

```html example
<ui-timeline label="History">
  <ui-timeline-item heading="Order placed" time="Monday"></ui-timeline-item>
  <ui-timeline-item heading="Payment received" time="Monday" tone="success">
    <svg slot="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12l5 5 9-10" /></svg>
    By card.
  </ui-timeline-item>
  <ui-timeline-item heading="Order shipped" time="Today" tone="info">
    <svg slot="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12l5 5 9-10" /></svg>
    Handed to the carrier.
  </ui-timeline-item>
</ui-timeline>
```

```tsx example
import { Timeline, TimelineItem } from 'picoui/react';

const CheckIcon = () => (
  <svg className="app-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M5 12l5 5 9-10" />
  </svg>
);

function Example() {
  return (
    <Timeline label="History">
      <TimelineItem heading="Order placed" time="Monday" />
      <TimelineItem heading="Payment received" time="Monday" tone="success" icon={<CheckIcon />}>
        By card.
      </TimelineItem>
      <TimelineItem heading="Order shipped" time="Today" tone="info" icon={<CheckIcon />}>
        Handed to the carrier.
      </TimelineItem>
    </Timeline>
  );
}
```

```vue example
<script setup lang="ts">
import { Timeline, TimelineItem } from 'picoui/vue';
</script>

<template>
  <Timeline label="History">
    <TimelineItem heading="Order placed" time="Monday" />
    <TimelineItem heading="Payment received" time="Monday" tone="success">
      <template #icon>
        <svg class="app-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M5 12l5 5 9-10" />
        </svg>
      </template>
      By card.
    </TimelineItem>
    <TimelineItem heading="Order shipped" time="Today" tone="info">
      <template #icon>
        <svg class="app-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M5 12l5 5 9-10" />
        </svg>
      </template>
      Handed to the carrier.
    </TimelineItem>
  </Timeline>
</template>
```
