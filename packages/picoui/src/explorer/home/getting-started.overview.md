# Getting started

One package for all three stacks. Install it, then use the elements in the form your app is written in.

## Install

```sh
npm install picoui
```

## Custom elements

An import registers an element, `picoui/all` registers all of them.

```html
<ui-text-field name="city" label="City" description="Where the invoices go"></ui-text-field>
```

```ts
import 'picoui/text-field';

const field = document.querySelector('ui-text-field')!;

field.addEventListener('input', () => console.log(field.value));
```

## React

The components of `picoui/react`, their props typed; a field's `onChange` gets its value.

```tsx
import { Button, TextField, useDialogs } from 'picoui/react';

function Example() {
  const dialogs = useDialogs();

  return (
    <>
      <TextField name="city" label="City" onChange={(value) => console.log(value)} />
      <Button onClick={() => dialogs.info({ content: 'The report is ready.' })}>Report</Button>
    </>
  );
}
```

## Vue

The components of `picoui/vue`; a field binds its value with `v-model`.

```vue
<script setup lang="ts">
import { ref } from 'vue';

import { TextField } from 'picoui/vue';

const city = ref('Berlin');
</script>

<template>
  <TextField v-model="city" name="city" label="City" />
</template>
```

## Lit

The custom elements in Lit's templates, and `picoui/lit` for templates as content and for forms: [Lit](#home/lit).

## Testing

How an app tests its pages with the elements, in jsdom and in a browser: [Testing](#home/testing).
