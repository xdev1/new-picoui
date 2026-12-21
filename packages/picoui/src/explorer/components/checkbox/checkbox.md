# Checkbox

One box with its label, for a yes or no in a form.

## States

The `label` is beside it, a `description` below the label. It is off at the start, or `checked`; a `disabled` one cannot be
changed.

```html example
<form class="app-form">
  <ui-checkbox name="first" label="Newsletter" description="Once a month, no more" checked></ui-checkbox>
  <ui-checkbox name="second" label="Share it with the team"></ui-checkbox>
  <ui-checkbox name="third" label="Not available" disabled></ui-checkbox>
</form>
```

```tsx example
import { Checkbox } from 'picoui/react';

<form className="app-form">
  <Checkbox name="first" label="Newsletter" description="Once a month, no more" defaultChecked />
  <Checkbox name="second" label="Share it with the team" />
  <Checkbox name="third" label="Not available" disabled />
</form>;
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Checkbox } from 'picoui/vue';

const newsletter = ref(true);
</script>

<template>
  <form class="app-form">
    <Checkbox v-model="newsletter" name="first" label="Newsletter" description="Once a month, no more" />
    <Checkbox name="second" label="Share it with the team" />
    <Checkbox name="third" label="Not available" disabled />
  </form>
</template>
```

## Value

`change` fires when the user switches it; `checked` is its state. In React, `onChange` gets the state, in
Vue it is the `v-model`.

```html example
<ui-checkbox label="Newsletter"></ui-checkbox>
<p>It is <output>off</output>.</p>
```

```ts example
import 'picoui/checkbox';

const field = document.querySelector('ui-checkbox')!;
const output = document.querySelector('output')!;

field.addEventListener('change', () => {
  output.value = field.checked ? 'on' : 'off';
});
```

```tsx example
import { useState } from 'react';

import { Checkbox } from 'picoui/react';

function Example() {
  const [checked, setChecked] = useState(false);

  return (
    <>
      <Checkbox label="Newsletter" checked={checked} onChange={setChecked} />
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

import { Checkbox } from 'picoui/vue';

const checked = ref(false);
</script>

<template>
  <Checkbox v-model="checked" label="Newsletter" />
  <p>It is <output>{{ checked ? 'on' : 'off' }}</output>.</p>
</template>
```

## In a form

A `required` one must be on to submit the form. The form gets its `value` under the `name` while it is on (`on`, unless
the app gives another one), and nothing while it is off.

```html example
<form class="app-form">
  <ui-checkbox name="consent" value="given" label="I accept the terms" required></ui-checkbox>
  <div>
    <ui-button variant="primary">Submit</ui-button>
    <ui-button type="reset">Reset</ui-button>
  </div>
</form>
<p>Submitted: <output>nothing yet</output></p>
```

```ts example
import 'picoui/button';
import 'picoui/checkbox';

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

import { Button, Checkbox } from 'picoui/react';

function Example() {
  const [submitted, setSubmitted] = useState('nothing yet');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))));
  };

  return (
    <>
      <form className="app-form" onSubmit={submit}>
        <Checkbox name="consent" value="given" label="I accept the terms" required />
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

import { Button, Checkbox } from 'picoui/vue';

const submitted = ref('nothing yet');

function submit(event: Event) {
  submitted.value = JSON.stringify(Object.fromEntries(new FormData(event.target as HTMLFormElement)));
}
</script>

<template>
  <form class="app-form" @submit.prevent="submit">
    <Checkbox name="consent" value="given" label="I accept the terms" required />
    <div class="app-buttons">
      <Button variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
    </div>
  </form>
  <p>Submitted: <output>{{ submitted }}</output></p>
</template>
```

## Some of them

A checkbox for a whole list is `indeterminate` while only some of it is checked: a dash in the box. It is only a look,
`checked` stays.

```html example only
<ui-checkbox label="All days" data-all></ui-checkbox>
<ui-checkbox label="Saturday" checked data-day></ui-checkbox>
<ui-checkbox label="Sunday" data-day></ui-checkbox>
```

```ts example
import type { CheckboxElement } from 'picoui';
import 'picoui/checkbox';

const all = document.querySelector<CheckboxElement>('[data-all]')!;
const days = [...document.querySelectorAll<CheckboxElement>('[data-day]')];

function show() {
  all.checked = days.every((day) => day.checked);
  all.indeterminate = !all.checked && days.some((day) => day.checked);
}

days.forEach((day) => day.addEventListener('change', show));

all.addEventListener('change', () => {
  days.forEach((day) => {
    day.checked = all.checked;
  });
});

show();
```

## In another language

The message of a `required` one is in the language of the app root. `germanI18n` is the app's `I18nAdapter`, here with
the messages of `picoui/locales/de.json`.

```html example
<ui-app-root>
  <form class="app-form">
    <ui-checkbox name="consent" label="Ich akzeptiere die Bedingungen" required></ui-checkbox>
    <div><ui-button variant="primary">Absenden</ui-button></div>
  </form>
</ui-app-root>
```

```ts example
import 'picoui/app-root';
import 'picoui/button';
import 'picoui/checkbox';

import { germanI18n } from '../../i18n.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;

document.querySelector('form')!.addEventListener('submit', (event) => event.preventDefault());
```

```tsx example
import { AppRoot, Button, Checkbox } from 'picoui/react';

import { germanI18n } from '../../i18n.js';

<AppRoot i18n={germanI18n}>
  <form className="app-form" onSubmit={(event) => event.preventDefault()}>
    <Checkbox name="consent" label="Ich akzeptiere die Bedingungen" required />
    <div>
      <Button variant="primary">Absenden</Button>
    </div>
  </form>
</AppRoot>;
```

```vue example
<script setup lang="ts">
import { AppRoot, Button, Checkbox } from 'picoui/vue';

import { germanI18n } from '../../i18n.js';
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <form class="app-form" @submit.prevent>
      <Checkbox name="consent" label="Ich akzeptiere die Bedingungen" required />
      <div class="app-buttons">
        <Button variant="primary">Absenden</Button>
      </div>
    </form>
  </AppRoot>
</template>
```
