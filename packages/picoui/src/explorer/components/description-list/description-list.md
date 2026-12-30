# Description list

Labels with their values, e.g. a record's fields: the labels in one column, each value beside its label.

## Labels and values

An entry is a label and its value. The labels are one column, as wide as the longest of them, aligned to its end.

```html example
<ui-description-list>
  <ui-description-list-item label="Status">Planned</ui-description-list-item>
  <ui-description-list-item label="Start">December 14, 2026, 10:00 AM</ui-description-list-item>
  <ui-description-list-item label="Room">Berlin, 4th floor</ui-description-list-item>
</ui-description-list>
```

```tsx example
import { DescriptionList, DescriptionListItem } from 'picoui/react';

<DescriptionList>
  <DescriptionListItem label="Status">Planned</DescriptionListItem>
  <DescriptionListItem label="Start">December 14, 2026, 10:00 AM</DescriptionListItem>
  <DescriptionListItem label="Room">Berlin, 4th floor</DescriptionListItem>
</DescriptionList>;
```

```vue example
<script setup lang="ts">
import { DescriptionList, DescriptionListItem } from 'picoui/vue';
</script>

<template>
  <DescriptionList>
    <DescriptionListItem label="Status">Planned</DescriptionListItem>
    <DescriptionListItem label="Start">December 14, 2026, 10:00 AM</DescriptionListItem>
    <DescriptionListItem label="Room">Berlin, 4th floor</DescriptionListItem>
  </DescriptionList>
</template>
```

## Any value

A value is a text, or anything else: a badge, a link, a long text that wraps.

```html example
<ui-description-list style="max-width: 32rem">
  <ui-description-list-item label="Status">
    <ui-badge tone="info">Planned</ui-badge>
  </ui-description-list-item>
  <ui-description-list-item label="Website">
    <ui-link href="https://example.com">example.com</ui-link>
  </ui-description-list-item>
  <ui-description-list-item label="Agenda">
    The annual accounts, the auditor's report, the budget of the coming year and the election of a new member of the audit committee.
  </ui-description-list-item>
</ui-description-list>
```

```tsx example
import { Badge, DescriptionList, DescriptionListItem, Link } from 'picoui/react';

<DescriptionList style={{ maxWidth: '32rem' }}>
  <DescriptionListItem label="Status">
    <Badge tone="info">Planned</Badge>
  </DescriptionListItem>
  <DescriptionListItem label="Website">
    <Link href="https://example.com">example.com</Link>
  </DescriptionListItem>
  <DescriptionListItem label="Agenda">
    The annual accounts, the auditor's report, the budget of the coming year and the election of a new member of the
    audit committee.
  </DescriptionListItem>
</DescriptionList>;
```

```vue example
<script setup lang="ts">
import { Badge, DescriptionList, DescriptionListItem, Link } from 'picoui/vue';
</script>

<template>
  <DescriptionList style="max-width: 32rem">
    <DescriptionListItem label="Status">
      <Badge tone="info">Planned</Badge>
    </DescriptionListItem>
    <DescriptionListItem label="Website">
      <Link href="https://example.com">example.com</Link>
    </DescriptionListItem>
    <DescriptionListItem label="Agenda">
      The annual accounts, the auditor's report, the budget of the coming year and the election of a new member of the audit committee.
    </DescriptionListItem>
  </DescriptionList>
</template>
```

## In a card

A record's details as a part of a page: the list in a card, which has the heading.

```html example
<ui-card heading="Supervisory Board" style="max-width: 24rem">
  <ui-description-list>
    <ui-description-list-item label="Chairperson">Ada Lovelace</ui-description-list-item>
    <ui-description-list-item label="Members">12</ui-description-list-item>
    <ui-description-list-item label="Founded">2019</ui-description-list-item>
  </ui-description-list>
</ui-card>
```

```tsx example
import { Card, DescriptionList, DescriptionListItem } from 'picoui/react';

<Card heading="Supervisory Board" style={{ maxWidth: '24rem' }}>
  <DescriptionList>
    <DescriptionListItem label="Chairperson">Ada Lovelace</DescriptionListItem>
    <DescriptionListItem label="Members">12</DescriptionListItem>
    <DescriptionListItem label="Founded">2019</DescriptionListItem>
  </DescriptionList>
</Card>;
```

```vue example
<script setup lang="ts">
import { Card, DescriptionList, DescriptionListItem } from 'picoui/vue';
</script>

<template>
  <Card heading="Supervisory Board" style="max-width: 24rem">
    <DescriptionList>
      <DescriptionListItem label="Chairperson">Ada Lovelace</DescriptionListItem>
      <DescriptionListItem label="Members">12</DescriptionListItem>
      <DescriptionListItem label="Founded">2019</DescriptionListItem>
    </DescriptionList>
  </Card>
</template>
```

## Narrow

In a narrow list each label is above its value. The list follows its own width, not the window's.

```html example
<ui-description-list style="width: 14rem">
  <ui-description-list-item label="Status">Planned</ui-description-list-item>
  <ui-description-list-item label="Start">December 14, 2026, 10:00 AM</ui-description-list-item>
  <ui-description-list-item label="Room">Berlin, 4th floor</ui-description-list-item>
</ui-description-list>
```

```tsx example
import { DescriptionList, DescriptionListItem } from 'picoui/react';

<DescriptionList style={{ width: '14rem' }}>
  <DescriptionListItem label="Status">Planned</DescriptionListItem>
  <DescriptionListItem label="Start">December 14, 2026, 10:00 AM</DescriptionListItem>
  <DescriptionListItem label="Room">Berlin, 4th floor</DescriptionListItem>
</DescriptionList>;
```

```vue example
<script setup lang="ts">
import { DescriptionList, DescriptionListItem } from 'picoui/vue';
</script>

<template>
  <DescriptionList style="width: 14rem">
    <DescriptionListItem label="Status">Planned</DescriptionListItem>
    <DescriptionListItem label="Start">December 14, 2026, 10:00 AM</DescriptionListItem>
    <DescriptionListItem label="Room">Berlin, 4th floor</DescriptionListItem>
  </DescriptionList>
</template>
```
