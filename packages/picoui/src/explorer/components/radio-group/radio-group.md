# Radio group

A radio button per option, under one label: for one value out of a short list, all of it in sight. The arrow keys move
the choice.

## Options

The `options` are data; one may have a `description`, a `disabled` one cannot be chosen. The `value` is the chosen one's.

```html example
<ui-radio-group label="Delivery"></ui-radio-group>
<p>Chosen: <output>standard</output></p>
```

```ts example
import 'picoui/radio-group';

const group = document.querySelector('ui-radio-group')!;
const output = document.querySelector('output')!;

group.options = [
  {
    value: 'standard',
    label: 'Standard',
    description: '3 to 5 days, free',
  },
  {
    value: 'express',
    label: 'Express',
    description: 'Next day, 9.90',
  },
  {
    value: 'drone',
    label: 'Drone',
    description: 'Not in your region',
    disabled: true,
  },
];

group.value = 'standard';

group.addEventListener('change', () => {
  output.value = group.value;
});
```

```tsx example
import { useState } from 'react';

import type { FieldOption } from 'picoui/react';
import { RadioGroup } from 'picoui/react';

const deliveries: FieldOption[] = [
  {
    value: 'standard',
    label: 'Standard',
    description: '3 to 5 days, free',
  },
  {
    value: 'express',
    label: 'Express',
    description: 'Next day, 9.90',
  },
  {
    value: 'drone',
    label: 'Drone',
    description: 'Not in your region',
    disabled: true,
  },
];

function Example() {
  const [delivery, setDelivery] = useState('standard');

  return (
    <>
      <RadioGroup label="Delivery" options={deliveries} value={delivery} onChange={setDelivery} />
      <p>
        Chosen: <output>{delivery}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { FieldOption } from 'picoui/vue';
import { RadioGroup } from 'picoui/vue';

const delivery = ref('standard');

const deliveries: FieldOption[] = [
  {
    value: 'standard',
    label: 'Standard',
    description: '3 to 5 days, free',
  },
  {
    value: 'express',
    label: 'Express',
    description: 'Next day, 9.90',
  },
  {
    value: 'drone',
    label: 'Drone',
    description: 'Not in your region',
    disabled: true,
  },
];
</script>

<template>
  <RadioGroup v-model="delivery" label="Delivery" :options="deliveries" />
  <p>Chosen: <output>{{ delivery }}</output></p>
</template>
```

## In a row

With `orientation="horizontal"` the options are in a row, which wraps.

```html example
<ui-radio-group label="Size" orientation="horizontal"></ui-radio-group>
```

```ts example
import 'picoui/radio-group';

document.querySelector('ui-radio-group')!.options = ['Small', 'Medium', 'Large']
  .map((size) => ({ value: size.toLowerCase(), label: size }));
```

```tsx example
import { RadioGroup } from 'picoui/react';

const sizes = ['Small', 'Medium', 'Large'].map((size) => ({
  value: size.toLowerCase(),
  label: size,
}));

function Example() {
  return <RadioGroup label="Size" orientation="horizontal" options={sizes} />;
}
```

```vue example
<script setup lang="ts">
import { RadioGroup } from 'picoui/vue';

const sizes = ['Small', 'Medium', 'Large'].map((size) => ({
  value: size.toLowerCase(),
  label: size,
}));
</script>

<template>
  <RadioGroup label="Size" orientation="horizontal" :options="sizes" />
</template>
```

## Segmented

With `appearance="segmented"` the options are the segments of one control: for a few short ones, e.g. a filter or a
view.

```html example
<ui-radio-group label="Paid" appearance="segmented"></ui-radio-group>
```

```ts example
import 'picoui/radio-group';

const group = document.querySelector('ui-radio-group')!;

group.options = [
  { value: 'all', label: 'All' },
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
];

group.value = 'all';
```

```tsx example
import { useState } from 'react';

import { RadioGroup } from 'picoui/react';

const answers = [
  { value: 'all', label: 'All' },
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
];

function Example() {
  const [paid, setPaid] = useState('all');

  return <RadioGroup label="Paid" appearance="segmented" options={answers} value={paid} onChange={setPaid} />;
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { RadioGroup } from 'picoui/vue';

const answers = [
  { value: 'all', label: 'All' },
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
];
const paid = ref('all');
</script>

<template>
  <RadioGroup v-model="paid" label="Paid" appearance="segmented" :options="answers" />
</template>
```

## In a form

The form has the value under the `name`. `required` asks for a choice.

```html example
<form class="app-form">
  <ui-radio-group name="size" label="Size" required></ui-radio-group>
  <div>
    <ui-button variant="primary">Submit</ui-button>
    <ui-button type="reset">Reset</ui-button>
  </div>
</form>
<p>Submitted: <output>nothing yet</output></p>
```

```ts example
import 'picoui/button';
import 'picoui/radio-group';

const form = document.querySelector('form')!;
const output = document.querySelector('output')!;

document.querySelector('ui-radio-group')!.options = ['Small', 'Medium', 'Large']
  .map((size) => ({ value: size.toLowerCase(), label: size }));

form.addEventListener('submit', (event) => {
  event.preventDefault();
  output.value = String(new FormData(form).get('size'));
});
```

```tsx example
import type { FormEvent } from 'react';
import { useState } from 'react';

import { Button, RadioGroup } from 'picoui/react';

const sizes = ['Small', 'Medium', 'Large'].map((size) => ({
  value: size.toLowerCase(),
  label: size,
}));

function Example() {
  const [submitted, setSubmitted] = useState('nothing yet');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(String(new FormData(event.currentTarget).get('size')));
  };

  return (
    <>
      <form className="app-form" onSubmit={submit}>
        <RadioGroup name="size" label="Size" options={sizes} required />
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

import { Button, RadioGroup } from 'picoui/vue';

const sizes = ['Small', 'Medium', 'Large'].map((size) => ({
  value: size.toLowerCase(),
  label: size,
}));
const submitted = ref('nothing yet');

function submit(event: Event) {
  submitted.value = String(new FormData(event.target as HTMLFormElement).get('size'));
}
</script>

<template>
  <form class="app-form" @submit.prevent="submit">
    <RadioGroup name="size" label="Size" :options="sizes" required />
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
    <ui-radio-group name="size" label="Größe" required></ui-radio-group>
    <div><ui-button variant="primary">Absenden</ui-button></div>
  </form>
</ui-app-root>
```

```ts example
import 'picoui/app-root';
import 'picoui/button';
import 'picoui/radio-group';

import { germanI18n } from '../../i18n.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;

document.querySelector('ui-radio-group')!.options = ['Klein', 'Mittel', 'Groß']
  .map((size) => ({ value: size.toLowerCase(), label: size }));

document.querySelector('form')!.addEventListener('submit', (event) => event.preventDefault());
```

```tsx example
import { AppRoot, Button, RadioGroup } from 'picoui/react';

import { germanI18n } from '../../i18n.js';

const sizes = ['Klein', 'Mittel', 'Groß'].map((size) => ({
  value: size.toLowerCase(),
  label: size,
}));

function Example() {
  return (
    <AppRoot i18n={germanI18n}>
      <form className="app-form" onSubmit={(event) => event.preventDefault()}>
        <RadioGroup name="size" label="Größe" options={sizes} required />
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
import { AppRoot, Button, RadioGroup } from 'picoui/vue';

import { germanI18n } from '../../i18n.js';

const sizes = ['Klein', 'Mittel', 'Groß'].map((size) => ({
  value: size.toLowerCase(),
  label: size,
}));
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <form class="app-form" @submit.prevent>
      <RadioGroup name="size" label="Größe" :options="sizes" required />
      <div class="app-buttons">
        <Button variant="primary">Absenden</Button>
      </div>
    </form>
  </AppRoot>
</template>
```
