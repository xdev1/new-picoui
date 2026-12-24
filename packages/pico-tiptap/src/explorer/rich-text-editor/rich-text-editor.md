# Rich text editor

A form field for formatted text, on the editor [Tiptap](https://tiptap.dev), with the package `pico-tiptap`. Its value is
HTML, or JSON.

## Basics

`rows` is its least height, in lines; it grows with its text, up to `maxRows`.

```html example
<ui-rich-text-editor
  label="Description"
  placeholder="What is it about?"
  rows="4"
  max-rows="10"
></ui-rich-text-editor>
```

```tsx example
import { RichTextEditor } from 'pico-tiptap/react';

<RichTextEditor label="Description" placeholder="What is it about?" rows={4} maxRows={10} />;
```

```vue example
<script setup lang="ts">
import { RichTextEditor } from 'pico-tiptap/vue';
</script>

<template>
  <RichTextEditor label="Description" placeholder="What is it about?" :rows="4" :max-rows="10" />
</template>
```

## The value

The text as HTML (or [as JSON](#rich-text-editor/as-json)), `''` when it has no content.

```html example
<ui-stack>
  <ui-rich-text-editor label="Note" rows="3" value="<p>Call <strong>Ada</strong> back.</p>"></ui-rich-text-editor>
  <code></code>
</ui-stack>
```

```ts example
const field = document.querySelector('ui-rich-text-editor')!;
const code = document.querySelector('code')!;
const show = () => {
  code.textContent = field.value;
};

field.addEventListener('input', show);
show();
```

```tsx example
import { useState } from 'react';

import { Stack } from 'picoui/react';

import { RichTextEditor } from 'pico-tiptap/react';

function Example() {
  const [note, setNote] = useState('<p>Call <strong>Ada</strong> back.</p>');

  return (
    <Stack>
      <RichTextEditor label="Note" rows={3} value={note} onChange={setNote} />
      <code>{note}</code>
    </Stack>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Stack } from 'picoui/vue';

import { RichTextEditor } from 'pico-tiptap/vue';

const note = ref('<p>Call <strong>Ada</strong> back.</p>');
</script>

<template>
  <Stack>
    <RichTextEditor v-model="note" label="Note" :rows="3" />
    <code>{{ note }}</code>
  </Stack>
</template>
```

## As JSON

With `format="json"` the value is Tiptap's document as a JSON text, for an app that works with the text's parts (its
headings, its images). `''` is still an empty one.

```html example
<ui-stack>
  <ui-rich-text-editor label="Note" rows="3" format="json"></ui-rich-text-editor>
  <code></code>
</ui-stack>
```

```ts example
const field = document.querySelector('ui-rich-text-editor')!;
const code = document.querySelector('code')!;
const show = () => {
  code.textContent = field.value;
};

field.value = JSON.stringify({
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Call Ada back.',
        },
      ],
    },
  ],
});

field.addEventListener('input', show);
show();
```

```tsx example
import { useState } from 'react';

import { Stack } from 'picoui/react';

import { RichTextEditor } from 'pico-tiptap/react';

const start = JSON.stringify({
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Call Ada back.',
        },
      ],
    },
  ],
});

function Example() {
  const [note, setNote] = useState(start);

  return (
    <Stack>
      <RichTextEditor label="Note" rows={3} format="json" value={note} onChange={setNote} />
      <code>{note}</code>
    </Stack>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Stack } from 'picoui/vue';

import { RichTextEditor } from 'pico-tiptap/vue';

const start = JSON.stringify({
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Call Ada back.',
        },
      ],
    },
  ],
});

const note = ref(start);
</script>

<template>
  <Stack>
    <RichTextEditor v-model="note" label="Note" :rows="3" format="json" />
    <code>{{ note }}</code>
  </Stack>
</template>
```

## In a form

A field like the others: it is in the form's data under its `name`, and a required one needs a text.

```html example
<form>
  <ui-stack>
    <ui-text-field name="title" label="Title" required></ui-text-field>
    <ui-rich-text-editor name="text" label="Text" required></ui-rich-text-editor>
    <ui-cluster>
      <ui-button variant="primary">Save</ui-button>
      <ui-button type="reset">Reset</ui-button>
    </ui-cluster>
    <code></code>
  </ui-stack>
</form>
```

```ts example
const form = document.querySelector('form')!;
const code = document.querySelector('code')!;

form.addEventListener('submit', (event) => {
  event.preventDefault();
  code.textContent = String(new FormData(form).get('text'));
});
```

```tsx example
import type { FormEvent } from 'react';
import { useState } from 'react';

import { Button, Cluster, Stack, TextField } from 'picoui/react';

import { RichTextEditor } from 'pico-tiptap/react';

function Example() {
  const [saved, setSaved] = useState('');

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaved(String(new FormData(event.currentTarget).get('text')));
  };

  return (
    <form onSubmit={save}>
      <Stack>
        <TextField name="title" label="Title" required />
        <RichTextEditor name="text" label="Text" required />
        <Cluster>
          <Button variant="primary">Save</Button>
          <Button type="reset">Reset</Button>
        </Cluster>
        <code>{saved}</code>
      </Stack>
    </form>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, Cluster, Stack, TextField } from 'picoui/vue';

import { RichTextEditor } from 'pico-tiptap/vue';

const saved = ref('');

const save = (event: Event) => {
  saved.value = String(new FormData(event.target as HTMLFormElement).get('text'));
};
</script>

<template>
  <form @submit.prevent="save">
    <Stack>
      <TextField name="title" label="Title" required />
      <RichTextEditor name="text" label="Text" required />
      <Cluster>
        <Button variant="primary">Save</Button>
        <Button type="reset">Reset</Button>
      </Cluster>
      <code>{{ saved }}</code>
    </Stack>
  </form>
</template>
```

## Toolbar

The tools by their names, in the order of the list; `'|'` is a separator.

```html example
<ui-rich-text-editor label="Comment" rows="3"></ui-rich-text-editor>
```

```ts example
const field = document.querySelector('ui-rich-text-editor')!;

field.toolbar = ['bold', 'italic', '|', 'bulletList', 'link', '|', 'clearFormatting'];
```

```tsx example
import { RichTextEditor } from 'pico-tiptap/react';

<RichTextEditor
  label="Comment"
  rows={3}
  toolbar={['bold', 'italic', '|', 'bulletList', 'link', '|', 'clearFormatting']}
/>;
```

```vue example
<script setup lang="ts">
import { RichTextEditor } from 'pico-tiptap/vue';
</script>

<template>
  <RichTextEditor
    label="Comment"
    :rows="3"
    :toolbar="['bold', 'italic', '|', 'bulletList', 'link', '|', 'clearFormatting']"
  />
</template>
```

## Own tools

A tool of your own gets Tiptap's `editor`, with all of its commands. With `menu` it opens a menu. After `onSelect`, also
an async one with a dialog in it, the cursor is where it was.

```html example
<ui-rich-text-editor label="Letter" value="<p>Dear {{First name}},</p>"></ui-rich-text-editor>
```

```ts example
import type { RichTextTool } from 'pico-tiptap';

// Two of Tabler's icons.
const iconOf = (path: string) =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'%3E%3Cpath d='${path}'/%3E%3C/svg%3E")`;

const toolbar: readonly RichTextTool[] = [
  'bold',
  'italic',
  '|',
  {
    id: 'today',
    label: 'Insert the date',
    icon: iconOf('M4 7h16v13h-16zM4 11h16M8 3v4M16 3v4'),
    onSelect: (editor) => editor.commands.insertContent(new Date().toLocaleDateString('en-US')),
  },
  {
    id: 'placeholder',
    label: 'Insert a placeholder',
    icon: iconOf(
      'M8 4a2 2 0 0 0 -2 2v3a2 3 0 0 1 -2 3a2 3 0 0 1 2 3v3a2 2 0 0 0 2 2M16 4a2 2 0 0 1 2 2v3a2 3 0 0 0 2 3a2 3 0 0 0 -2 3v3a2 2 0 0 1 -2 2',
    ),
    menu: (editor) =>
      ['First name', 'Last name', 'Company'].map((label) => ({
        label,
        onSelect: () => editor.chain().focus().insertContent(`{{${label}}}`).run(),
      })),
  },
];

document.querySelector('ui-rich-text-editor')!.toolbar = toolbar;
```

```tsx example
import type { RichTextTool } from 'pico-tiptap/react';
import { RichTextEditor } from 'pico-tiptap/react';

// Two of Tabler's icons.
const iconOf = (path: string) =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'%3E%3Cpath d='${path}'/%3E%3C/svg%3E")`;

const toolbar: readonly RichTextTool[] = [
  'bold',
  'italic',
  '|',
  {
    id: 'today',
    label: 'Insert the date',
    icon: iconOf('M4 7h16v13h-16zM4 11h16M8 3v4M16 3v4'),
    onSelect: (editor) => editor.commands.insertContent(new Date().toLocaleDateString('en-US')),
  },
  {
    id: 'placeholder',
    label: 'Insert a placeholder',
    icon: iconOf(
      'M8 4a2 2 0 0 0 -2 2v3a2 3 0 0 1 -2 3a2 3 0 0 1 2 3v3a2 2 0 0 0 2 2M16 4a2 2 0 0 1 2 2v3a2 3 0 0 0 2 3a2 3 0 0 0 -2 3v3a2 2 0 0 1 -2 2',
    ),
    menu: (editor) =>
      ['First name', 'Last name', 'Company'].map((label) => ({
        label,
        onSelect: () => editor.chain().focus().insertContent(`{{${label}}}`).run(),
      })),
  },
];

function Example() {
  return <RichTextEditor label="Letter" defaultValue="<p>Dear {{First name}},</p>" toolbar={toolbar} />;
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { RichTextTool } from 'pico-tiptap/vue';
import { RichTextEditor } from 'pico-tiptap/vue';

// Two of Tabler's icons.
const iconOf = (path: string) =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'%3E%3Cpath d='${path}'/%3E%3C/svg%3E")`;

const toolbar: readonly RichTextTool[] = [
  'bold',
  'italic',
  '|',
  {
    id: 'today',
    label: 'Insert the date',
    icon: iconOf('M4 7h16v13h-16zM4 11h16M8 3v4M16 3v4'),
    onSelect: (editor) => editor.commands.insertContent(new Date().toLocaleDateString('en-US')),
  },
  {
    id: 'placeholder',
    label: 'Insert a placeholder',
    icon: iconOf('M8 4a2 2 0 0 0 -2 2v3a2 3 0 0 1 -2 3a2 3 0 0 1 2 3v3a2 2 0 0 0 2 2M16 4a2 2 0 0 1 2 2v3a2 3 0 0 0 2 3a2 3 0 0 0 -2 3v3a2 2 0 0 1 -2 2'),
    menu: (editor) =>
      ['First name', 'Last name', 'Company'].map((label) => ({
        label,
        onSelect: () => editor.chain().focus().insertContent(`{{${label}}}`).run(),
      })),
  },
];

const letter = ref('<p>Dear {{First name}},</p>');
</script>

<template>
  <RichTextEditor v-model="letter" label="Letter" :toolbar="toolbar" />
</template>
```

## Choosing an image

`pickImage` is your app's way to choose an image, e.g. a dialog with its media library. It gives the image, or nothing
when the user cancels. With it, the toolbar has the image button. `pickLink` is the same for links.

```html example
<ui-rich-text-editor label="Article" value="<p>A day in the mountains.</p>"></ui-rich-text-editor>
```

```ts example
import { DialogsController } from 'picoui';
import 'picoui/radio-group';

import { mediaLibrary } from './server.js';

const field = document.querySelector('ui-rich-text-editor')!;
const dialogs = new DialogsController(field);

field.pickImage = async () => {
  const choice = document.createElement('ui-radio-group');

  choice.name = 'image';
  choice.label = 'Media library';
  choice.value = 'morning';
  choice.options = mediaLibrary.map(({ id, title }) => ({ value: id, label: title }));

  const answer = await dialogs.form({ title: 'Image', content: choice });

  return answer.canceled ? null : mediaLibrary.find((image) => image.id === choice.value);
};
```

```tsx example
import { RadioGroup, useDialogs } from 'picoui/react';

import { RichTextEditor } from 'pico-tiptap/react';

import { mediaLibrary } from './server.js';

const options = mediaLibrary.map(({ id, title }) => ({ value: id, label: title }));

function Example() {
  const dialogs = useDialogs();

  const pickImage = async () => {
    const answer = await dialogs.form({
      title: 'Image',
      content: <RadioGroup name="image" label="Media library" options={options} required />,
    });

    return answer.canceled ? null : mediaLibrary.find((image) => image.id === answer.data.string('image'));
  };

  return <RichTextEditor label="Article" defaultValue="<p>A day in the mountains.</p>" pickImage={pickImage} />;
}
```

```vue example
<script setup lang="ts">
import { h, ref } from 'vue';

import { RadioGroup, useDialogs } from 'picoui/vue';

import { RichTextEditor } from 'pico-tiptap/vue';

import { mediaLibrary } from './server.js';

const article = ref('<p>A day in the mountains.</p>');
const options = mediaLibrary.map(({ id, title }) => ({ value: id, label: title }));
const dialogs = useDialogs();

const pickImage = async () => {
  const answer = await dialogs.form({
    title: 'Image',
    content: () => h(RadioGroup, { name: 'image', label: 'Media library', options, required: true }),
  });

  return answer.canceled ? null : mediaLibrary.find((image) => image.id === answer.data.string('image'));
};
</script>

<template>
  <RichTextEditor v-model="article" label="Article" :pick-image="pickImage" />
</template>
```

## Uploading images

`uploadImage` stores an image that is pasted or dropped, and gives its address. Meanwhile the user goes on writing. Without
`pickImage` the image button opens the browser's file dialog.

```html example
<ui-rich-text-editor label="Article" placeholder="Drop an image here."></ui-rich-text-editor>
```

```ts example
import { uploadImage } from './server.js';

document.querySelector('ui-rich-text-editor')!.uploadImage = uploadImage;
```

```tsx example
import { RichTextEditor } from 'pico-tiptap/react';

import { uploadImage } from './server.js';

<RichTextEditor label="Article" placeholder="Drop an image here." uploadImage={uploadImage} />;
```

```vue example
<script setup lang="ts">
import { RichTextEditor } from 'pico-tiptap/vue';

import { uploadImage } from './server.js';
</script>

<template>
  <RichTextEditor label="Article" placeholder="Drop an image here." :upload-image="uploadImage" />
</template>
```

## Extensions

Any extension of Tiptap, from its site or your own; one with the name of a built-in one replaces it. `contentStyles` is the
CSS for what it adds.

```html example
<ui-rich-text-editor
  label="Recipe"
  value="<p>Mix the flour and the eggs.</p><aside>The eggs at room temperature.</aside>"
></ui-rich-text-editor>
```

```ts example
import { Node } from '@tiptap/core';

import type { RichTextTool } from 'pico-tiptap';

// A note of its own, as `<aside>` in the value.
const Note = Node.create({
  name: 'note',
  group: 'block',
  content: 'inline*',
  parseHTML: () => [{ tag: 'aside' }],
  renderHTML: () => ['aside', 0],
});

const toolbar: readonly RichTextTool[] = [
  'bold',
  'italic',
  '|',
  {
    id: 'note',
    label: 'Note',
    icon:
      `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'%3E%3Cpath d='M4 5h16v14h-16zM8 9h8M8 13h5'/%3E%3C/svg%3E")`,
    isActive: (editor) => editor.isActive('note'),
    onSelect: (editor) => editor.commands.toggleNode('note', 'paragraph'),
  },
];

const noteStyles = `
  aside {
    padding: 0.5em 0.75em;
    border-inline-start: 3px solid orange;
    background: color-mix(in srgb, orange 12%, transparent);
  }
`;

const field = document.querySelector('ui-rich-text-editor')!;

field.extensions = [Note];
field.toolbar = toolbar;
field.contentStyles = noteStyles;
```

```tsx example
import { Node } from '@tiptap/core';

import type { RichTextTool } from 'pico-tiptap/react';
import { RichTextEditor } from 'pico-tiptap/react';

// A note of its own, as `<aside>` in the value.
const Note = Node.create({
  name: 'note',
  group: 'block',
  content: 'inline*',
  parseHTML: () => [{ tag: 'aside' }],
  renderHTML: () => ['aside', 0],
});

const toolbar: readonly RichTextTool[] = [
  'bold',
  'italic',
  '|',
  {
    id: 'note',
    label: 'Note',
    icon:
      `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'%3E%3Cpath d='M4 5h16v14h-16zM8 9h8M8 13h5'/%3E%3C/svg%3E")`,
    isActive: (editor) => editor.isActive('note'),
    onSelect: (editor) => editor.commands.toggleNode('note', 'paragraph'),
  },
];

const noteStyles = `
  aside {
    padding: 0.5em 0.75em;
    border-inline-start: 3px solid orange;
    background: color-mix(in srgb, orange 12%, transparent);
  }
`;

const extensions = [Note];
const recipe = '<p>Mix the flour and the eggs.</p><aside>The eggs at room temperature.</aside>';

function Example() {
  return (
    <RichTextEditor
      label="Recipe"
      defaultValue={recipe}
      extensions={extensions}
      toolbar={toolbar}
      contentStyles={noteStyles}
    />
  );
}
```

```vue example
<script setup lang="ts">
import { Node } from '@tiptap/core';
import { ref } from 'vue';

import type { RichTextTool } from 'pico-tiptap/vue';
import { RichTextEditor } from 'pico-tiptap/vue';

// A note of its own, as `<aside>` in the value.
const Note = Node.create({
  name: 'note',
  group: 'block',
  content: 'inline*',
  parseHTML: () => [{ tag: 'aside' }],
  renderHTML: () => ['aside', 0],
});

const toolbar: readonly RichTextTool[] = [
  'bold',
  'italic',
  '|',
  {
    id: 'note',
    label: 'Note',
    icon:
      `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'%3E%3Cpath d='M4 5h16v14h-16zM8 9h8M8 13h5'/%3E%3C/svg%3E")`,
    isActive: (editor) => editor.isActive('note'),
    onSelect: (editor) => editor.commands.toggleNode('note', 'paragraph'),
  },
];

const noteStyles = `
  aside {
    padding: 0.5em 0.75em;
    border-inline-start: 3px solid orange;
    background: color-mix(in srgb, orange 12%, transparent);
  }
`;

const extensions = [Note];
const recipe = ref('<p>Mix the flour and the eggs.</p><aside>The eggs at room temperature.</aside>');
</script>

<template>
  <RichTextEditor
    v-model="recipe"
    label="Recipe"
    :extensions="extensions"
    :toolbar="toolbar"
    :content-styles="noteStyles"
  />
</template>
```

## States

An error of the app's form, read-only (without a toolbar) and disabled.

```html example
<ui-stack>
  <ui-rich-text-editor label="With an error" rows="2" error="Please add a source."></ui-rich-text-editor>
  <ui-rich-text-editor label="Read-only" rows="2" readonly value="<p>Read, but not changed.</p>"></ui-rich-text-editor>
  <ui-rich-text-editor label="Disabled" rows="2" disabled value="<p>Read, but not changed.</p>"></ui-rich-text-editor>
</ui-stack>
```

```tsx example
import { Stack } from 'picoui/react';

import { RichTextEditor } from 'pico-tiptap/react';

<Stack>
  <RichTextEditor label="With an error" rows={2} error="Please add a source." />
  <RichTextEditor label="Read-only" rows={2} readOnly value="<p>Read, but not changed.</p>" />
  <RichTextEditor label="Disabled" rows={2} disabled value="<p>Read, but not changed.</p>" />
</Stack>;
```

```vue example
<script setup lang="ts">
import { Stack } from 'picoui/vue';

import { RichTextEditor } from 'pico-tiptap/vue';

const text = '<p>Read, but not changed.</p>';
</script>

<template>
  <Stack>
    <RichTextEditor label="With an error" :rows="2" error="Please add a source." />
    <RichTextEditor label="Read-only" :rows="2" readonly :model-value="text" />
    <RichTextEditor label="Disabled" :rows="2" disabled :model-value="text" />
  </Stack>
</template>
```
