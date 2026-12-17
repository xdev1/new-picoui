# Switch

A yes or no that looks like a switch: for a setting that works at once. It is a checkbox in all the rest.

## States

The `label` is beside it, a `description` below the label. It is off at the start, or `checked`; a `disabled` one cannot be
changed.

```html example
<form class="app-form">
  <ui-switch name="first" label="Notifications" description="By email" checked></ui-switch>
  <ui-switch name="second" label="Share it with the team"></ui-switch>
  <ui-switch name="third" label="Not available" disabled></ui-switch>
</form>
```

```tsx example
import { Switch } from '@local/picoui/react';

<form className="app-form">
  <Switch name="first" label="Notifications" description="By email" defaultChecked />
  <Switch name="second" label="Share it with the team" />
  <Switch name="third" label="Not available" disabled />
</form>;
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Switch } from '@local/picoui/vue';

const notifications = ref(true);
</script>

<template>
  <form class="app-form">
    <Switch v-model="notifications" name="first" label="Notifications" description="By email" />
    <Switch name="second" label="Share it with the team" />
    <Switch name="third" label="Not available" disabled />
  </form>
</template>
```

## Value

`change` fires when the user switches it; `checked` is its state. In React, `onChange` gets the state, in
Vue it is the `v-model`.

```html example
<ui-switch label="Notifications"></ui-switch>
<p>It is <output>off</output>.</p>
```

```ts example
import '@local/picoui/switch';

const field = document.querySelector('ui-switch')!;
const output = document.querySelector('output')!;

field.addEventListener('change', () => {
  output.value = field.checked ? 'on' : 'off';
});
```

```tsx example
import { useState } from 'react';

import { Switch } from '@local/picoui/react';

function Example() {
  const [checked, setChecked] = useState(false);

  return (
    <>
      <Switch label="Notifications" checked={checked} onChange={setChecked} />
      <p>
        It is <output>{checked ? 'on' : 'off'}</output>.
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Switch } from '@local/picoui/vue';

const checked = ref(false);
</script>

<template>
  <Switch v-model="checked" label="Notifications" />
  <p>It is <output>{{ checked ? 'on' : 'off' }}</output>.</p>
</template>
```

## In a form

A `required` one must be on to submit the form. The form gets its `value` under the `name` while it is on (`on`, unless
the app gives another one), and nothing while it is off.

```html example
<form class="app-form">
  <ui-switch name="consent" value="given" label="I agree to be contacted" required></ui-switch>
  <div>
    <ui-button variant="primary">Submit</ui-button>
    <ui-button type="reset">Reset</ui-button>
  </div>
</form>
<p>Submitted: <output>nothing yet</output></p>
```

```ts example
import '@local/picoui/button';
import '@local/picoui/switch';

const form = document.querySelector('form')!;
const output = document.querySelector('output')!;

form.addEventListener('submit', (event) => {
  event.preventDefault();
  output.value = JSON.stringify(Object.fromEntries(new FormData(form)));
});
```

```tsx example
import type { FormEvent } from 'react';
import { useState } from 'react';

import { Button, Switch } from '@local/picoui/react';

function Example() {
  const [submitted, setSubmitted] = useState('nothing yet');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))));
  };

  return (
    <>
      <form className="app-form" onSubmit={submit}>
        <Switch name="consent" value="given" label="I agree to be contacted" required />
        <div>
          <Button variant="primary">Submit</Button> <Button type="reset">Reset</Button>
        </div>
      </form>
      <p>
        Submitted: <output>{submitted}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, Switch } from '@local/picoui/vue';

const submitted = ref('nothing yet');

function submit(event: Event) {
  submitted.value = JSON.stringify(Object.fromEntries(new FormData(event.target as HTMLFormElement)));
}
</script>

<template>
  <form class="app-form" @submit.prevent="submit">
    <Switch name="consent" value="given" label="I agree to be contacted" required />
    <div class="app-buttons">
      <Button variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
    </div>
  </form>
  <p>Submitted: <output>{{ submitted }}</output></p>
</template>
```
