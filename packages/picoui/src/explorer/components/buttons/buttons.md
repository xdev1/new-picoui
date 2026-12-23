# Buttons

The button of forms and toolbars. A button with a menu is on the page "Menus".

## Variants

`primary` is the main action of a view, at most one. `subtle` is a quiet button, `link` one that reads like a link in a
text.

```html example
<ui-button type="button" variant="primary">Primary</ui-button>
<ui-button type="button">Secondary</ui-button>
<ui-button type="button" variant="subtle">Subtle</ui-button>
<ui-button type="button" variant="link">Link</ui-button>
```

```tsx example
import { Button } from 'picoui/react';

<>
  <Button type="button" variant="primary">Primary</Button> <Button type="button">Secondary</Button>{' '}
  <Button type="button" variant="subtle">Subtle</Button> <Button type="button" variant="link">Link</Button>
</>;
```

```vue example
<script setup lang="ts">
import { Button } from 'picoui/vue';
</script>

<template>
  <div class="app-buttons">
    <Button type="button" variant="primary">Primary</Button>
    <Button type="button">Secondary</Button>
    <Button type="button" variant="subtle">Subtle</Button>
    <Button type="button" variant="link">Link</Button>
  </div>
</template>
```

## Danger

`danger` is for a button that destroys something. The `variant` says how loud it is: outlined where deleting is only on
offer, `primary` (filled) where it is the main action, as in a dialog that asks for it.

```html example
<ui-button type="button" danger>Delete</ui-button>
<ui-button type="button" variant="primary" danger>Delete project</ui-button>
<ui-button type="button" variant="subtle" danger>Remove</ui-button>
<ui-button type="button" variant="link" danger>Discard</ui-button>
```

```tsx example
import { Button } from 'picoui/react';

<>
  <Button type="button" danger>Delete</Button> <Button type="button" variant="primary" danger>Delete project</Button>
  {' '}
  <Button type="button" variant="subtle" danger>Remove</Button>{' '}
  <Button type="button" variant="link" danger>Discard</Button>
</>;
```

```vue example
<script setup lang="ts">
import { Button } from 'picoui/vue';
</script>

<template>
  <div class="app-buttons">
    <Button type="button" danger>Delete</Button>
    <Button type="button" variant="primary" danger>Delete project</Button>
    <Button type="button" variant="subtle" danger>Remove</Button>
    <Button type="button" variant="link" danger>Discard</Button>
  </div>
</template>
```

## Sizes

The `size` is the size of the text, which the padding follows.

```html example
<ui-button type="button" size="small">Small</ui-button>
<ui-button type="button">Medium</ui-button>
<ui-button type="button" size="large">Large</ui-button>
```

```tsx example
import { Button } from 'picoui/react';

<>
  <Button type="button" size="small">Small</Button> <Button type="button">Medium</Button>{' '}
  <Button type="button" size="large">Large</Button>
</>;
```

```vue example
<script setup lang="ts">
import { Button } from 'picoui/vue';
</script>

<template>
  <div class="app-buttons">
    <Button type="button" size="small">Small</Button>
    <Button type="button">Medium</Button>
    <Button type="button" size="large">Large</Button>
  </div>
</template>
```

## Disabled

A `disabled` button has no click and no focus.

```html example
<ui-button type="button" variant="primary" disabled>Primary</ui-button>
<ui-button type="button" disabled>Secondary</ui-button>
<ui-button type="button" variant="subtle" disabled>Subtle</ui-button>
```

```tsx example
import { Button } from 'picoui/react';

<>
  <Button type="button" variant="primary" disabled>Primary</Button> <Button type="button" disabled>Secondary</Button>
  {' '}
  <Button type="button" variant="subtle" disabled>Subtle</Button>
</>;
```

```vue example
<script setup lang="ts">
import { Button } from 'picoui/vue';
</script>

<template>
  <div class="app-buttons">
    <Button type="button" variant="primary" disabled>Primary</Button>
    <Button type="button" disabled>Secondary</Button>
    <Button type="button" variant="subtle" disabled>Subtle</Button>
  </div>
</template>
```

## Icon

An icon is content like the text. A button with nothing else has its name in the `aria-label`.

```html example
<ui-button type="button">
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
  New
</ui-button>
<ui-button type="button" aria-label="New">
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
</ui-button>
```

```tsx example
import { Button } from 'picoui/react';

function PlusIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function Example() {
  return (
    <>
      <Button type="button">
        <PlusIcon /> New
      </Button>{' '}
      <Button type="button" aria-label="New">
        <PlusIcon />
      </Button>
    </>
  );
}
```

```vue example plus-icon.vue
<template>
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
</template>
```

```vue example
<script setup lang="ts">
import { Button } from 'picoui/vue';

import PlusIcon from './plus-icon.vue';
</script>

<template>
  <div class="app-buttons">
    <Button type="button"><PlusIcon /> New</Button>
    <Button type="button" aria-label="New"><PlusIcon /></Button>
  </div>
</template>
```

## In a form

Without a `type`, the button submits its form, as a `<button>` does. `reset` resets it, `button` does neither.

```html example
<form class="app-form">
  <ui-text-field name="name" label="Name" value="Ada" required></ui-text-field>
  <div>
    <ui-button variant="primary">Submit</ui-button>
    <ui-button type="reset">Reset</ui-button>
    <ui-button type="button" data-count>Count</ui-button>
  </div>
</form>
<p>Submitted: <output>nothing yet</output></p>
```

```ts example
import 'picoui/button';
import 'picoui/text-field';

const form = document.querySelector('form')!;
const output = document.querySelector('output')!;

form.addEventListener('submit', (event) => {
  event.preventDefault();
  output.value = String(new FormData(form).get('name'));
});

document.querySelector('[data-count]')!.addEventListener('click', () => {
  output.value = `nothing, but ${String(new FormData(form).get('name')).length} characters`;
});
```

```tsx example
import type { FormEvent } from 'react';
import { useState } from 'react';

import { Button, TextField } from 'picoui/react';

function Example() {
  const [name, setName] = useState('Ada');
  const [submitted, setSubmitted] = useState('nothing yet');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(name);
  };

  return (
    <>
      <form className="app-form" onSubmit={submit}>
        <TextField name="name" label="Name" value={name} onChange={setName} required />
        <div>
          <Button variant="primary">Submit</Button> <Button type="reset">Reset</Button>{' '}
          <Button type="button" onClick={() => setSubmitted(`nothing, but ${name.length} characters`)}>
            Count
          </Button>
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

import { Button, TextField } from 'picoui/vue';

const name = ref('Ada');
const submitted = ref('nothing yet');
</script>

<template>
  <form class="app-form" @submit.prevent="submitted = name">
    <TextField v-model="name" name="name" label="Name" required />
    <div class="app-buttons">
      <Button variant="primary">Submit</Button>
      <Button type="reset">Reset</Button>
      <Button type="button" @click="submitted = `nothing, but ${name.length} characters`">Count</Button>
    </div>
  </form>
  <p>Submitted: <output>{{ submitted }}</output></p>
</template>
```

With `name` and `value`, the form's data says which button submitted it, as a `<button>`'s does: the value is in it
only while that button submits. The `submit` event's `submitter` stays empty (the browser takes only its own buttons).

```html example
<form class="app-form">
  <ui-text-field name="title" label="Title" value="Minutes" required></ui-text-field>
  <div>
    <ui-button variant="primary" name="action" value="save">Save</ui-button>
    <ui-button name="action" value="close">Save and close</ui-button>
  </div>
</form>
<p>Action: <output>nothing yet</output></p>
```

```ts example
import 'picoui/button';
import 'picoui/text-field';

const form = document.querySelector('form')!;
const output = document.querySelector('output')!;

form.addEventListener('submit', (event) => {
  event.preventDefault();
  output.value = String(new FormData(form).get('action'));
});
```

```tsx example
import type { FormEvent } from 'react';
import { useState } from 'react';

import { Button, TextField } from 'picoui/react';

function Example() {
  const [action, setAction] = useState('nothing yet');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAction(String(new FormData(event.currentTarget).get('action')));
  };

  return (
    <>
      <form className="app-form" onSubmit={submit}>
        <TextField name="title" label="Title" defaultValue="Minutes" required />
        <div>
          <Button variant="primary" name="action" value="save">Save</Button>{' '}
          <Button name="action" value="close">Save and close</Button>
        </div>
      </form>
      <p>
        Action: <output>{action}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, TextField } from 'picoui/vue';

const title = ref('Minutes');
const action = ref('nothing yet');

function submit(event: Event) {
  action.value = String(new FormData(event.currentTarget as HTMLFormElement).get('action'));
}
</script>

<template>
  <form class="app-form" @submit.prevent="submit">
    <TextField v-model="title" name="title" label="Title" required />
    <div class="app-buttons">
      <Button variant="primary" name="action" value="save">Save</Button>
      <Button name="action" value="close">Save and close</Button>
    </div>
  </form>
  <p>Action: <output>{{ action }}</output></p>
</template>
```

## Outside its form

With `form`, the `id` of its form, a button submits a form it is not inside of, e.g. from a page's header.

```html example
<form class="app-form" id="city-form">
  <ui-text-field name="city" label="City" value="Berlin" required></ui-text-field>
</form>
<ui-button variant="primary" form="city-form" title="Saves the city">Save</ui-button>
<p>Submitted: <output>nothing yet</output></p>
```

```ts example
import 'picoui/button';
import 'picoui/text-field';

const form = document.querySelector('form')!;
const output = document.querySelector('output')!;

form.addEventListener('submit', (event) => {
  event.preventDefault();
  output.value = String(new FormData(form).get('city'));
});
```

```tsx example
import type { FormEvent } from 'react';
import { useId, useState } from 'react';

import { Button, TextField } from 'picoui/react';

function Example() {
  const formId = useId();
  const [city, setCity] = useState('Berlin');
  const [submitted, setSubmitted] = useState('nothing yet');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(city);
  };

  return (
    <>
      <form className="app-form" id={formId} onSubmit={submit}>
        <TextField name="city" label="City" value={city} onChange={setCity} required />
      </form>
      <Button variant="primary" form={formId} title="Saves the city">
        Save
      </Button>
      <p>
        Submitted: <output>{submitted}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref, useId } from 'vue';

import { Button, TextField } from 'picoui/vue';

const formId = useId();
const city = ref('Berlin');
const submitted = ref('nothing yet');
</script>

<template>
  <form :id="formId" class="app-form" @submit.prevent="submitted = city">
    <TextField v-model="city" name="city" label="City" required />
  </form>
  <Button variant="primary" :form="formId" title="Saves the city">Save</Button>
  <p>Submitted: <output>{{ submitted }}</output></p>
</template>
```
