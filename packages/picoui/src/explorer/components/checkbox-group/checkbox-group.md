# Checkbox group

A checkbox per option, under one label: for several values out of a short list.

## Options

The `options` are data; one may have a `description`, a `disabled` one cannot be checked. The `values` are the checked
ones.

```html example
<ui-checkbox-group label="Toppings" description="As many as you like"></ui-checkbox-group>
<p>Chosen: <output>cheese</output></p>
```

```ts example
import 'picoui/checkbox-group';

const group = document.querySelector('ui-checkbox-group')!;
const output = document.querySelector('output')!;

group.options = [
  { value: 'cheese', label: 'Cheese' },
  { value: 'olives', label: 'Olives' },
  {
    value: 'truffle',
    label: 'Truffle',
    description: 'Sold out',
    disabled: true,
  },
];

group.values = ['cheese'];

group.addEventListener('change', () => {
  output.value = group.values.join(', ') || 'nothing';
});
```

```tsx example
import { useState } from 'react';

import type { FieldOption } from 'picoui/react';
import { CheckboxGroup } from 'picoui/react';

const toppings: FieldOption[] = [
  { value: 'cheese', label: 'Cheese' },
  { value: 'olives', label: 'Olives' },
  {
    value: 'truffle',
    label: 'Truffle',
    description: 'Sold out',
    disabled: true,
  },
];

function Example() {
  const [values, setValues] = useState<readonly string[]>(['cheese']);

  return (
    <>
      <CheckboxGroup
        label="Toppings"
        description="As many as you like"
        options={toppings}
        values={values}
        onChange={setValues}
      />
      <p>
        Chosen: <output>{values.join(', ') || 'nothing'}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { FieldOption } from 'picoui/vue';
import { CheckboxGroup } from 'picoui/vue';

const values = ref(['cheese']);

const toppings: FieldOption[] = [
  { value: 'cheese', label: 'Cheese' },
  { value: 'olives', label: 'Olives' },
  {
    value: 'truffle',
    label: 'Truffle',
    description: 'Sold out',
    disabled: true,
  },
];
</script>

<template>
  <CheckboxGroup v-model="values" label="Toppings" description="As many as you like" :options="toppings" />
  <p>Chosen: <output>{{ values.join(', ') || 'nothing' }}</output></p>
</template>
```

## In a row

With `orientation="horizontal"` the options are in a row, which wraps.

```html example
<ui-checkbox-group label="Days" orientation="horizontal"></ui-checkbox-group>
```

```ts example
import 'picoui/checkbox-group';

document.querySelector('ui-checkbox-group')!.options = ['Monday', 'Wednesday', 'Friday']
  .map((day) => ({ value: day.toLowerCase(), label: day }));
```

```tsx example
import { CheckboxGroup } from 'picoui/react';

const days = ['Monday', 'Wednesday', 'Friday'].map((day) => ({
  value: day.toLowerCase(),
  label: day,
}));

function Example() {
  return <CheckboxGroup label="Days" orientation="horizontal" options={days} />;
}
```

```vue example
<script setup lang="ts">
import { CheckboxGroup } from 'picoui/vue';

const days = ['Monday', 'Wednesday', 'Friday'].map((day) => ({
  value: day.toLowerCase(),
  label: day,
}));
</script>

<template>
  <CheckboxGroup label="Days" orientation="horizontal" :options="days" />
</template>
```

## In a form

The form has an entry per value under the `name`. `required` asks for at least one.

```html example
<form class="app-form">
  <ui-checkbox-group name="days" label="Days" required></ui-checkbox-group>
  <div>
    <ui-button variant="primary">Submit</ui-button>
    <ui-button type="reset">Reset</ui-button>
  </div>
</form>
<p>Submitted: <output>nothing yet</output></p>
```

```ts example
import 'picoui/button';
import 'picoui/checkbox-group';

const form = document.querySelector('form')!;
const output = document.querySelector('output')!;

document.querySelector('ui-checkbox-group')!.options = ['Monday', 'Wednesday', 'Friday']
  .map((day) => ({ value: day.toLowerCase(), label: day }));

form.addEventListener('submit', (event) => {
  event.preventDefault();
  output.value = new FormData(form).getAll('days').join(', ');
});
```

```tsx example
import type { FormEvent } from 'react';
import { useState } from 'react';

import { Button, CheckboxGroup } from 'picoui/react';

const days = ['Monday', 'Wednesday', 'Friday'].map((day) => ({
  value: day.toLowerCase(),
  label: day,
}));

function Example() {
  const [submitted, setSubmitted] = useState('nothing yet');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(new FormData(event.currentTarget).getAll('days').join(', '));
  };

  return (
    <>
      <form className="app-form" onSubmit={submit}>
        <CheckboxGroup name="days" label="Days" options={days} required />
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

import { Button, CheckboxGroup } from 'picoui/vue';

const days = ['Monday', 'Wednesday', 'Friday'].map((day) => ({
  value: day.toLowerCase(),
  label: day,
}));
const submitted = ref('nothing yet');

function submit(event: Event) {
  submitted.value = new FormData(event.target as HTMLFormElement).getAll('days').join(', ');
}
</script>

<template>
  <form class="app-form" @submit.prevent="submit">
    <CheckboxGroup name="days" label="Days" :options="days" required />
    <div class="app-buttons">
      <Button variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
    </div>
  </form>
  <p>Submitted: <output>{{ submitted }}</output></p>
</template>
```

## In another language

The message of a `required` one is in the language of the app root. `germanI18n` is the app's `I18nAdapter`, here with
the messages of `picoui/locales/de.json`.

```html example
<ui-app-root>
  <form class="app-form">
    <ui-checkbox-group name="days" label="Tage" required></ui-checkbox-group>
    <div><ui-button variant="primary">Absenden</ui-button></div>
  </form>
</ui-app-root>
```

```ts example
import 'picoui/app-root';
import 'picoui/button';
import 'picoui/checkbox-group';

import { germanI18n } from '../../i18n.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;

document.querySelector('ui-checkbox-group')!.options = ['Montag', 'Mittwoch', 'Freitag']
  .map((day) => ({ value: day.toLowerCase(), label: day }));

document.querySelector('form')!.addEventListener('submit', (event) => event.preventDefault());
```

```tsx example
import { AppRoot, Button, CheckboxGroup } from 'picoui/react';

import { germanI18n } from '../../i18n.js';

const days = ['Montag', 'Mittwoch', 'Freitag'].map((day) => ({
  value: day.toLowerCase(),
  label: day,
}));

function Example() {
  return (
    <AppRoot i18n={germanI18n}>
      <form className="app-form" onSubmit={(event) => event.preventDefault()}>
        <CheckboxGroup name="days" label="Tage" options={days} required />
        <div>
          <Button variant="primary">Absenden</Button>
        </div>
      </form>
    </AppRoot>
  );
}
```

```vue example
<script setup lang="ts">
import { AppRoot, Button, CheckboxGroup } from 'picoui/vue';

import { germanI18n } from '../../i18n.js';

const days = ['Montag', 'Mittwoch', 'Freitag'].map((day) => ({
  value: day.toLowerCase(),
  label: day,
}));
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <form class="app-form" @submit.prevent>
      <CheckboxGroup name="days" label="Tage" :options="days" required />
      <div class="app-buttons">
        <Button variant="primary">Absenden</Button>
      </div>
    </form>
  </AppRoot>
</template>
```
