# Status view

Why there is nothing to show, or nothing else: an empty list, a page not found, an error.

## Kinds

Each `kind` has its icon, its heading and its message, in the language of the app root.

```html example
<ui-radio-group appearance="segmented" aria-label="Kind"></ui-radio-group>
<ui-status-view kind="empty"></ui-status-view>
```

```ts example
import type { StatusViewKind } from 'picoui';
import 'picoui/radio-group';
import 'picoui/status-view';

const view = document.querySelector('ui-status-view')!;
const kinds = document.querySelector('ui-radio-group')!;

kinds.options = ['empty', 'no-results', 'not-found', 'forbidden', 'expired', 'maintenance', 'error']
  .map((kind) => ({ value: kind, label: kind }));

kinds.value = view.kind;

kinds.addEventListener('change', () => {
  view.kind = kinds.value as StatusViewKind;
});
```

```tsx example
import { useState } from 'react';

import type { StatusViewKind } from 'picoui/react';
import { RadioGroup, StatusView } from 'picoui/react';

const kinds = ['empty', 'no-results', 'not-found', 'forbidden', 'expired', 'maintenance', 'error']
  .map((kind) => ({ value: kind, label: kind }));

function Example() {
  const [kind, setKind] = useState<StatusViewKind>('empty');

  return (
    <>
      <RadioGroup
        appearance="segmented"
        options={kinds}
        value={kind}
        onChange={(value) => setKind(value as StatusViewKind)}
      />
      <StatusView kind={kind} />
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { StatusViewKind } from 'picoui/vue';
import { RadioGroup, StatusView } from 'picoui/vue';

const kind = ref<StatusViewKind>('empty');

const kinds = ['empty', 'no-results', 'not-found', 'forbidden', 'expired', 'maintenance', 'error']
  .map((each) => ({ value: each, label: each }));
</script>

<template>
  <RadioGroup v-model="kind" appearance="segmented" :options="kinds" />
  <StatusView :kind="kind" />
</template>
```

## Own texts

The app's `heading` and `message` replace those of the kind, its slot `icon` the icon.

```html example
<ui-status-view kind="empty" heading="No employees yet" message="Add the first one with “New employee”.">
  <svg slot="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
    <circle cx="12" cy="8" r="4" />
    <path d="M5 21v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" />
  </svg>
</ui-status-view>
```

```tsx example
import { StatusView } from 'picoui/react';

<StatusView
  kind="empty"
  heading="No employees yet"
  message="Add the first one with “New employee”."
  icon={
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M5 21v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" />
    </svg>
  }
/>;
```

```vue example
<script setup lang="ts">
import { StatusView } from 'picoui/vue';
</script>

<template>
  <StatusView kind="empty" heading="No employees yet" message="Add the first one with “New employee”.">
    <template #icon>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M5 21v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" />
      </svg>
    </template>
  </StatusView>
</template>
```

## Action

With an `action-label` there is a button below the message. A click fires `action` (React: `onAction`, Vue: `@action`).

```html example
<ui-status-view kind="error" action-label="Try again"></ui-status-view>
<p>Attempts: <output>0</output></p>
```

```ts example
import 'picoui/status-view';

const output = document.querySelector('output')!;

document.querySelector('ui-status-view')!.addEventListener('action', () => {
  output.value = String(Number(output.value) + 1);
});
```

```tsx example
import { useState } from 'react';

import { StatusView } from 'picoui/react';

function Example() {
  const [attempts, setAttempts] = useState(0);

  return (
    <>
      <StatusView kind="error" actionLabel="Try again" onAction={() => setAttempts(attempts + 1)} />
      <p>
        Attempts: <output>{attempts}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { StatusView } from 'picoui/vue';

const attempts = ref(0);
</script>

<template>
  <StatusView kind="error" action-label="Try again" @action="attempts++" />
  <p>Attempts: <output>{{ attempts }}</output></p>
</template>
```

## More content

The content goes below the message, e.g. an error id. The slot `footer` is below a line, `hint` a small note at the end.

```html example
<ui-status-view kind="error">
  <code>Error id: 7f3a-22c1</code>
  <span slot="footer">Call the help desk: 4711</span>
  <span slot="hint">Version 1.2.3</span>
</ui-status-view>
```

```tsx example
import { StatusView } from 'picoui/react';

<StatusView kind="error" footer="Call the help desk: 4711" hint="Version 1.2.3">
  <code>Error id: 7f3a-22c1</code>
</StatusView>;
```

```vue example
<script setup lang="ts">
import { StatusView } from 'picoui/vue';
</script>

<template>
  <StatusView kind="error">
    <code>Error id: 7f3a-22c1</code>
    <template #footer>Call the help desk: 4711</template>
    <template #hint>Version 1.2.3</template>
  </StatusView>
</template>
```

## A whole screen

`layout="screen"` is a card on a screen of its own, which fills its container: before the app is there, or in its place.
The `headline` and the `subheadline` are the app's brand.

```html example
<div class="app-window">
  <ui-status-view
    layout="screen"
    kind="not-found"
    headline="Back Office"
    subheadline="Acme Corporate"
    action-label="Back to the start page"
  ></ui-status-view>
</div>
```

```tsx example
import { StatusView } from 'picoui/react';

<div className="app-window">
  <StatusView
    layout="screen"
    kind="not-found"
    headline="Back Office"
    subheadline="Acme Corporate"
    actionLabel="Back to the start page"
  />
</div>;
```

```vue example
<script setup lang="ts">
import { StatusView } from 'picoui/vue';
</script>

<template>
  <div class="app-window">
    <StatusView
      layout="screen"
      kind="not-found"
      headline="Back Office"
      subheadline="Acme Corporate"
      action-label="Back to the start page"
    />
  </div>
</template>
```

## In another language

The heading and the message of a `kind` are in the language of the app root. `germanI18n` is the app's `I18nAdapter`,
here with the messages of `picoui/locales/de.json`.

```html example
<ui-app-root>
  <ui-status-view kind="no-results"></ui-status-view>
</ui-app-root>
```

```ts example
import 'picoui/app-root';
import 'picoui/status-view';

import { germanI18n } from '../../i18n.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;
```

```tsx example
import { AppRoot, StatusView } from 'picoui/react';

import { germanI18n } from '../../i18n.js';

<AppRoot i18n={germanI18n}>
  <StatusView kind="no-results" />
</AppRoot>;
```

```vue example
<script setup lang="ts">
import { AppRoot, StatusView } from 'picoui/vue';

import { germanI18n } from '../../i18n.js';
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <StatusView kind="no-results" />
  </AppRoot>
</template>
```
