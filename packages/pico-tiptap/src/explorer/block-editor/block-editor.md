# Block editor

A form field for a longer text made of blocks, on the editor [Tiptap](https://tiptap.dev), with the package
`pico-tiptap`. Its value is HTML, or [JSON](#rich-text-editor/as-json).

## Basics

Type a `/` for the menu of the blocks. `rows` is its least height, in lines; it grows with its text, up to `maxRows`.

```html example
<ui-block-editor label="Notes" placeholder="Write, or type / for blocks" rows="6"></ui-block-editor>
```

```tsx example
import { BlockEditor } from 'pico-tiptap/react';

<BlockEditor label="Notes" placeholder="Write, or type / for blocks" rows={6} />;
```

```vue example
<script setup lang="ts">
import { BlockEditor } from 'pico-tiptap/vue';
</script>

<template>
  <BlockEditor label="Notes" placeholder="Write, or type / for blocks" :rows="6" />
</template>
```

## Blocks

The entries of the menu by their names, in the order of the list; the same ones are offered by a block's "Turn into".

```html example
<ui-block-editor label="Agenda" value="<h2>Monday</h2><p></p>"></ui-block-editor>
```

```ts example
document.querySelector('ui-block-editor')!.blocks = ['paragraph', 'heading2', 'bulletList'];
```

```tsx example
import type { BlockEditorBlock } from 'pico-tiptap/react';
import { BlockEditor } from 'pico-tiptap/react';

const blocks: readonly BlockEditorBlock[] = ['paragraph', 'heading2', 'bulletList'];

function Example() {
  return <BlockEditor label="Agenda" defaultValue="<h2>Monday</h2><p></p>" blocks={blocks} />;
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { BlockEditorBlock } from 'pico-tiptap/vue';
import { BlockEditor } from 'pico-tiptap/vue';

const agenda = ref('<h2>Monday</h2><p></p>');
const blocks: readonly BlockEditorBlock[] = ['paragraph', 'heading2', 'bulletList'];
</script>

<template>
  <BlockEditor v-model="agenda" label="Agenda" :blocks="blocks" />
</template>
```

## Own blocks

An entry of your own gets Tiptap's `editor`; the `/` and what was typed after it are gone. `onSelect` may be async, with a
dialog in it.

```html example
<ui-block-editor label="Notes" placeholder="Type /meeting" rows="6"></ui-block-editor>
```

```ts example
import type { BlockEditorBlock } from 'pico-tiptap';

// One of Tabler's icons.
const calendarIcon =
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'%3E%3Cpath d='M4 7h16v13h-16zM4 11h16M8 3v4M16 3v4'/%3E%3C/svg%3E")`;

const blocks: readonly BlockEditorBlock[] = [
  'paragraph',
  'heading2',
  'bulletList',
  {
    id: 'meeting',
    label: 'Meeting',
    icon: calendarIcon,
    onSelect: (editor) =>
      editor.commands.insertContent(`
        <h2>Meeting on ${new Date().toLocaleDateString('en-US')}</h2>
        <p><strong>Who:</strong></p>
        <p><strong>Decided:</strong></p>
      `),
  },
];

document.querySelector('ui-block-editor')!.blocks = blocks;
```

```tsx example
import type { BlockEditorBlock } from 'pico-tiptap/react';
import { BlockEditor } from 'pico-tiptap/react';

// One of Tabler's icons.
const calendarIcon =
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'%3E%3Cpath d='M4 7h16v13h-16zM4 11h16M8 3v4M16 3v4'/%3E%3C/svg%3E")`;

const blocks: readonly BlockEditorBlock[] = [
  'paragraph',
  'heading2',
  'bulletList',
  {
    id: 'meeting',
    label: 'Meeting',
    icon: calendarIcon,
    onSelect: (editor) =>
      editor.commands.insertContent(`
        <h2>Meeting on ${new Date().toLocaleDateString('en-US')}</h2>
        <p><strong>Who:</strong></p>
        <p><strong>Decided:</strong></p>
      `),
  },
];

function Example() {
  return <BlockEditor label="Notes" placeholder="Type /meeting" rows={6} blocks={blocks} />;
}
```

```vue example
<script setup lang="ts">
import type { BlockEditorBlock } from 'pico-tiptap/vue';
import { BlockEditor } from 'pico-tiptap/vue';

// One of Tabler's icons.
const calendarIcon =
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2'%3E%3Cpath d='M4 7h16v13h-16zM4 11h16M8 3v4M16 3v4'/%3E%3C/svg%3E")`;

const blocks: readonly BlockEditorBlock[] = [
  'paragraph',
  'heading2',
  'bulletList',
  {
    id: 'meeting',
    label: 'Meeting',
    icon: calendarIcon,
    onSelect: (editor) =>
      editor.commands.insertContent(`
        <h2>Meeting on ${new Date().toLocaleDateString('en-US')}</h2>
        <p><strong>Who:</strong></p>
        <p><strong>Decided:</strong></p>
      `),
  },
];
</script>

<template>
  <BlockEditor label="Notes" placeholder="Type /meeting" :rows="6" :blocks="blocks" />
</template>
```

## Toolbar

The tools above a selected text, the rich text editor's: names, `'|'`, and [own ones](#rich-text-editor/own-tools).

```html example
<ui-block-editor label="Notes" value="<p>Select a word of this text.</p>"></ui-block-editor>
```

```ts example
document.querySelector('ui-block-editor')!.toolbar = ['bold', 'italic', '|', 'link'];
```

```tsx example
import { BlockEditor } from 'pico-tiptap/react';

<BlockEditor
  label="Notes"
  defaultValue="<p>Select a word of this text.</p>"
  toolbar={['bold', 'italic', '|', 'link']}
/>;
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { BlockEditor } from 'pico-tiptap/vue';

const notes = ref('<p>Select a word of this text.</p>');
</script>

<template>
  <BlockEditor v-model="notes" label="Notes" :toolbar="['bold', 'italic', '|', 'link']" />
</template>
```

## Images

With `pickImage`, your way to choose one, or `uploadImage`, which stores a file, the menu has an image; one is pasted or
dropped too.

```html example
<ui-block-editor label="Page" placeholder="Drop an image here, or type /image"></ui-block-editor>
```

```ts example
import { uploadImage } from './server.js';

document.querySelector('ui-block-editor')!.uploadImage = uploadImage;
```

```tsx example
import { BlockEditor } from 'pico-tiptap/react';

import { uploadImage } from './server.js';

<BlockEditor label="Page" placeholder="Drop an image here, or type /image" uploadImage={uploadImage} />;
```

```vue example
<script setup lang="ts">
import { BlockEditor } from 'pico-tiptap/vue';

import { uploadImage } from './server.js';
</script>

<template>
  <BlockEditor label="Page" placeholder="Drop an image here, or type /image" :upload-image="uploadImage" />
</template>
```

## States

An error of the app's form, read-only (nothing beside the blocks) and disabled.

```html example
<ui-stack>
  <ui-block-editor label="With an error" rows="2" error="Please write something."></ui-block-editor>
  <ui-block-editor label="Read-only" rows="2" readonly value="<p>Read, but not changed.</p>"></ui-block-editor>
  <ui-block-editor label="Disabled" rows="2" disabled value="<p>Read, but not changed.</p>"></ui-block-editor>
</ui-stack>
```

```tsx example
import { Stack } from 'picoui/react';

import { BlockEditor } from 'pico-tiptap/react';

<Stack>
  <BlockEditor label="With an error" rows={2} error="Please write something." />
  <BlockEditor label="Read-only" rows={2} readOnly value="<p>Read, but not changed.</p>" />
  <BlockEditor label="Disabled" rows={2} disabled value="<p>Read, but not changed.</p>" />
</Stack>;
```

```vue example
<script setup lang="ts">
import { Stack } from 'picoui/vue';

import { BlockEditor } from 'pico-tiptap/vue';

const text = '<p>Read, but not changed.</p>';
</script>

<template>
  <Stack>
    <BlockEditor label="With an error" :rows="2" error="Please write something." />
    <BlockEditor label="Read-only" :rows="2" readonly :model-value="text" />
    <BlockEditor label="Disabled" :rows="2" disabled :model-value="text" />
  </Stack>
</template>
```
