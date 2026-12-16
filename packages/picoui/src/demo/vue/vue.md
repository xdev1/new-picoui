# Vue

Vue works with custom elements directly: the tags are used like Vue's own, without wrappers. A `:` sets a property, an
`@` listens to an event.

## Setup

Vite's Vue plugin has to know that the `ui-…` tags are custom elements, not Vue components:

```ts
// vite.config.ts
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    vue({ template: { compilerOptions: { isCustomElement: (tag) => tag.startsWith('ui-') } } }),
  ],
});
```

One import registers every element, once for the whole app. After it, each tag works in each `.vue` file without an import
of its own:

```ts
// main.ts
import '@local/picoui/all';
```

A smaller bundle imports only the elements it uses (`@local/picoui/text-field`). One that is missing there is an unknown
tag, which shows nothing and reports no error.

The app's root is inside a `<ui-app-root>`, which has the theme and the language of everything in it:

```html
<ui-app-root :theme="theme" :i18n="i18nAdapter">
  <RouterView />
</ui-app-root>
```

## v-model

`v-model` works with every field whose value is a text: the text fields, the select, combo and autocomplete fields with one
value, the date field. A checkbox and a switch have `checked` and the event `change` instead.

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { CheckboxElement } from '@local/picoui';

const name = ref('Ada');
const team = ref('design');
const day = ref('');
const subscribed = ref(true);
</script>

<template>
  <ui-form-layout style="max-width: 24rem">
    <ui-text-field v-model="name" label="Name"></ui-text-field>
    <ui-select-field v-model="team" label="Team">
      <ui-option value="design">Design</ui-option>
      <ui-option value="sales">Sales</ui-option>
    </ui-select-field>
    <ui-date-field v-model="day" label="First day"></ui-date-field>
    <ui-checkbox
      label="Newsletter"
      :checked="subscribed"
      @change="subscribed = ($event.target as CheckboxElement).checked"
    ></ui-checkbox>
  </ui-form-layout>
  <p>Data: <output>{{ { name, team, day, subscribed } }}</output></p>
</template>
```

## Numbers

A number field's value is a number, or `null` for none. Vue turns a bound `null` into `0` while the property is a
number, and `v-model` into an empty text, which the field refuses. So a small directive sets the property as it is.

```vue example
<script setup lang="ts">
import type { DirectiveBinding } from 'vue';
import { ref } from 'vue';

import type { NumberFieldElement } from '@local/picoui';

const amount = ref<number | null>(5);

const vValue = (field: NumberFieldElement, { value }: DirectiveBinding<number | null>) => {
  field.value = value;
};

function onInput(event: Event) {
  amount.value = (event.target as NumberFieldElement).value;
}
</script>

<template>
  <ui-number-field
    v-value="amount"
    label="Amount"
    :min="0"
    :step="1"
    style="max-width: 12rem"
    @input="onInput"
    @change="onInput"
  ></ui-number-field>
  <p>Amount: <output>{{ amount ?? 'none' }}</output></p>
  <ui-button @click="amount = null">Clear</ui-button>
</template>
```

## Objects and events

Lists, objects and functions are properties, bound like any other. A property of several words is written like in
JavaScript (`:maxChips`, not `:max-chips`). An event of the elements has its data in `detail`.

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { TreeViewNode } from '@local/picoui';

const selected = ref('contracts');

const nodes = ref<TreeViewNode[]>([
  {
    id: 'documents',
    label: 'Documents',
    children: [
      { id: 'contracts', label: 'Contracts' },
      { id: 'templates', label: 'Templates' },
    ],
  },
]);

function addFolder() {
  const number = nodes.value.length;

  nodes.value = [...nodes.value, { id: `folder-${number}`, label: `Folder ${number}` }];
}
</script>

<template>
  <ui-tree-view
    label="Folders"
    :nodes="nodes"
    :selected="selected"
    style="width: 18rem"
    @select="selected = $event.detail.id"
  ></ui-tree-view>
  <p>Selected: <output>{{ selected }}</output></p>
  <ui-button @click="addFolder">New folder</ui-button>
</template>
```

## Slots

The slots are the browser's: the attribute `slot` on the content, not Vue's `<template #actions>`. The content is Vue's,
also its own components.

```vue example
<script setup lang="ts">
import { ref } from 'vue';

const members = ref(7);
</script>

<template>
  <ui-page-header heading="Supervisory Board">
    <ui-badge slot="badges">{{ members }} members</ui-badge>
    <ui-button slot="actions" @click="members++">Add member</ui-button>
  </ui-page-header>
</template>
```

## Dialogs

A dialog takes its content as a DOM node. Vue's `<Teleport>` renders into that node: any HTML and any elements, which
stay part of the component, with its state and its events.

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { createDialogsController } from '@local/picoui';

const dialogs = createDialogsController();
const content = document.createElement('div');
const parts = ['the date and the place', 'the agenda', 'a link to answer'];
const guest = ref('');
const result = ref('–');

async function invite() {
  guest.value = '';

  const answer = await dialogs.form({ title: 'Invite a guest', content, buttons: { confirm: 'Invite' } });

  result.value = answer.canceled ? 'Canceled' : guest.value;
}
</script>

<template>
  <ui-button @click="invite">Invite a guest</ui-button>
  <p>Result: <output>{{ result }}</output></p>
  <Teleport :to="content">
    <p>The guest gets an <strong>email</strong> with:</p>
    <ul>
      <li v-for="part in parts" :key="part">{{ part }}</li>
    </ul>
    <ui-text-field v-model="guest" label="Name" required></ui-text-field>
    <p>It begins with <em>Dear {{ guest || '…' }}</em>.</p>
  </Teleport>
</template>
```

## Form

The fields belong to their `<form>` like the browser's own: it checks them and shows their messages, and its `submit` comes
only when all are valid. The server's error goes to the field's `setCustomValidity()`, by a template ref.

```vue example
<script setup lang="ts">
import { ref, useTemplateRef, watch } from 'vue';

import type { TextFieldElement } from '@local/picoui';

const username = ref('');
const email = ref('');
const result = ref('–');
const usernameField = useTemplateRef<TextFieldElement>('username-field');

// The error is about the name that was sent.
watch(username, () => usernameField.value?.setCustomValidity(''));

function save(event: SubmitEvent) {
  if (username.value === 'admin') {
    usernameField.value?.setCustomValidity('This username is taken.');
    (event.target as HTMLFormElement).reportValidity();
    return;
  }

  result.value = `${username.value}, ${email.value}`;
}
</script>

<template>
  <form style="max-width: 24rem" @submit.prevent="save">
    <ui-form-layout>
      <ui-text-field
        ref="username-field"
        v-model="username"
        label="Username"
        description="“admin” is taken."
        required
      ></ui-text-field>
      <ui-email-field v-model="email" label="Email" required></ui-email-field>
    </ui-form-layout>
    <p><ui-button type="submit" variant="primary">Save</ui-button></p>
  </form>
  <p>Saved: <output>{{ result }}</output></p>
</template>
```
