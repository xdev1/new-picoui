# Alert

A message in the page's flow, in the color and with the icon of its tone; as a banner, a strip across an app.

## Tones

The tone says what kind of message it is: its color, its icon, and how a screen reader announces it. `info` is the default.

```html example
<ui-stack style="max-width: 36rem">
  <ui-alert>The agenda was sent to all members on December 1.</ui-alert>
  <ui-alert tone="success">The minutes were approved on December 16.</ui-alert>
  <ui-alert tone="warning">The minutes are not approved yet and can still be changed.</ui-alert>
  <ui-alert tone="danger">The meeting was canceled: the board had no quorum.</ui-alert>
</ui-stack>
```

```tsx example
import { Alert, Stack } from 'picoui/react';

<Stack style={{ maxWidth: '36rem' }}>
  <Alert>The agenda was sent to all members on December 1.</Alert>
  <Alert tone="success">The minutes were approved on December 16.</Alert>
  <Alert tone="warning">The minutes are not approved yet and can still be changed.</Alert>
  <Alert tone="danger">The meeting was canceled: the board had no quorum.</Alert>
</Stack>;
```

```vue example
<script setup lang="ts">
import { Alert, Stack } from 'picoui/vue';
</script>

<template>
  <Stack style="max-width: 36rem">
    <Alert>The agenda was sent to all members on December 1.</Alert>
    <Alert tone="success">The minutes were approved on December 16.</Alert>
    <Alert tone="warning">The minutes are not approved yet and can still be changed.</Alert>
    <Alert tone="danger">The meeting was canceled: the board had no quorum.</Alert>
  </Stack>
</template>
```

## Heading

A short heading above the message says it in a few words.

```html example
<ui-alert tone="danger" heading="Meeting canceled" style="max-width: 36rem">
  The board had no quorum. A new date will be set by the chairperson.
</ui-alert>
```

```tsx example
import { Alert } from 'picoui/react';

<Alert tone="danger" heading="Meeting canceled" style={{ maxWidth: '36rem' }}>
  The board had no quorum. A new date will be set by the chairperson.
</Alert>;
```

```vue example
<script setup lang="ts">
import { Alert } from 'picoui/vue';
</script>

<template>
  <Alert tone="danger" heading="Meeting canceled" style="max-width: 36rem">
    The board had no quorum. A new date will be set by the chairperson.
  </Alert>
</template>
```

## Actions

What the user can do about the message is at the alert's end: a small button.

```html example
<ui-alert tone="warning" style="max-width: 36rem">
  The minutes are not approved yet.
  <ui-button slot="actions" type="button" size="small">Approve</ui-button>
</ui-alert>
```

```tsx example
import { Alert, Button } from 'picoui/react';

<Alert
  tone="warning"
  style={{ maxWidth: '36rem' }}
  actions={<Button type="button" size="small">Approve</Button>}
>
  The minutes are not approved yet.
</Alert>;
```

```vue example
<script setup lang="ts">
import { Alert, Button } from 'picoui/vue';
</script>

<template>
  <Alert tone="warning" style="max-width: 36rem">
    The minutes are not approved yet.
    <template #actions>
      <Button type="button" size="small">Approve</Button>
    </template>
  </Alert>
</template>
```

## Banner

A message of the whole app is a banner: a strip across its container, here above an app's top bar.

```html example
<ui-stack gap="none">
  <ui-alert tone="warning" banner>Maintenance today from 6 pm: the board manager will not be available for about an hour.</ui-alert>
  <ui-top-bar headline="Board manager"></ui-top-bar>
</ui-stack>
```

```tsx example
import { Alert, Stack, TopBar } from 'picoui/react';

<Stack gap="none">
  <Alert tone="warning" banner>
    Maintenance today from 6 pm: the board manager will not be available for about an hour.
  </Alert>
  <TopBar headline="Board manager" />
</Stack>;
```

```vue example
<script setup lang="ts">
import { Alert, Stack, TopBar } from 'picoui/vue';
</script>

<template>
  <Stack gap="none">
    <Alert tone="warning" banner>Maintenance today from 6 pm: the board manager will not be available for about an hour.</Alert>
    <TopBar headline="Board manager" />
  </Stack>
</template>
```

## Closable

With a close button the user takes the alert away. An app that wants to remember that listens to its `close` event.

```html example
<ui-alert closable style="max-width: 36rem">The agenda was sent to all members on December 1.</ui-alert>
```

```tsx example
import { Alert } from 'picoui/react';

<Alert
  closable
  style={{ maxWidth: '36rem' }}
>
  The agenda was sent to all members on December 1.
</Alert>;
```

```vue example
<script setup lang="ts">
import { Alert } from 'picoui/vue';
</script>

<template>
  <Alert closable style="max-width: 36rem">The agenda was sent to all members on December 1.</Alert>
</template>
```

## In another language

The close button's name for assistive tech ("Close") is the provider's text.

```html example
<ui-app-root>
  <ui-alert closable style="max-width: 36rem">Die Tagesordnung wurde am 1. Dezember an alle Mitglieder versandt.</ui-alert>
</ui-app-root>
```

```ts example
import 'picoui/alert';

import { germanI18n } from '../../i18n.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;
```

```tsx example
import { Alert, AppRoot } from 'picoui/react';

import { germanI18n } from '../../i18n.js';

<AppRoot i18n={germanI18n}>
  <Alert closable style={{ maxWidth: '36rem' }}>
    Die Tagesordnung wurde am 1. Dezember an alle Mitglieder versandt.
  </Alert>
</AppRoot>;
```

```vue example
<script setup lang="ts">
import { Alert, AppRoot } from 'picoui/vue';

import { germanI18n } from '../../i18n.js';
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <Alert closable style="max-width: 36rem">
      Die Tagesordnung wurde am 1. Dezember an alle Mitglieder versandt.
    </Alert>
  </AppRoot>
</template>
```
