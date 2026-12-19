# pico:ui – UI elements for any stack

Custom elements, with React and Vue components on top of them: form fields, buttons, tabs, menus, dialogs, toasts, a
data table, a tree view, a file upload and the frame of an app, all with one theme and one set of texts.

This demo is built with them: its frame is the cockpit, this page an app frame, and every page under
[Components](#home/components) has an overview, examples with their source, and the reference of its API.

## Why

- **One package, three stacks**: the same elements as custom elements, as React components and as Vue components.
  The switch in the top bar shows every example in each of them.
- **No runtime dependency**: an ES module for the latest Chrome, Edge, Firefox and Safari. React (19 or later) and Vue
  (3.5 or later) are needed only for their components.
- **Part of the form**: the fields belong to the `<form>` around them, like the browser's own, with its validity and
  its reset.
- **One theme**: the default look, or the look of Fluent UI or Mantine beside those libraries; see the settings in the
  top bar.
- **Any i18n library**: the texts come through an adapter of the app's; without one they are English.

## Getting started

```sh
npm install picoui
```

As custom elements: an import registers an element, `picoui/all` registers all of them.

```html
<ui-text-field name="city" label="City" description="Where the invoices go"></ui-text-field>
```

```ts
import 'picoui/text-field';

const field = document.querySelector('ui-text-field')!;

field.addEventListener('input', () => console.log(field.value));
```

With React:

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

With Vue:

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

## Status and license

An early version: the API may still change with every release. License: MIT.
