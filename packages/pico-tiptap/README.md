# pico-tiptap

Two editors for pico:ui, on [Tiptap](https://tiptap.dev). Both are form fields whose value is HTML or JSON, as custom
elements and as components for React and Vue:

- `<ui-rich-text-editor>` (`RichTextEditor`): a text with a toolbar.
- `<ui-block-editor>` (`BlockEditor`): a text made of blocks, as in Notion: a `/` opens a menu of them, a grip moves them.

```sh
npm install pico-tiptap picoui @tiptap/core @tiptap/pm @tiptap/starter-kit @tiptap/extension-image
```

```html
<script type="module">
  import 'pico-tiptap/rich-text-editor';
</script>

<ui-rich-text-editor name="description" label="Description" required></ui-rich-text-editor>
```

```tsx
import { RichTextEditor } from 'pico-tiptap/react';

<RichTextEditor label="Description" value={description} onChange={setDescription} />;
```

```vue
<script setup lang="ts">
import { RichTextEditor } from 'pico-tiptap/vue';
</script>

<template>
  <RichTextEditor v-model="description" label="Description" />
</template>
```

The block editor is used the same way: `pico-tiptap/block-editor`, and `BlockEditor` of the same entries.

- `toolbar`: which tools it shows (the block editor: above a selected text), in which order, and tools of your own, each with Tiptap's `editor`.
- `blocks` (the block editor): the entries of its `/` menu, and entries of your own.
- `pickImage`, `pickLink`: your app's own dialogs, e.g. its media library.
- `uploadImage`: stores an image the user pasted, dropped or chose.
- `format="json"`: the value is Tiptap's document as a JSON text, in place of HTML.
- `extensions`: any extension of Tiptap, e.g. tables or mentions.
- The theme and the language are those of the nearest `<ui-app-root>` (`AppRoot`). The translations:
  `pico-tiptap/locales/de.json`, the namespace `uiTiptap`.
- The package needs exactly the version of `picoui` it was released with.
- The value is from a browser: sanitize its HTML it on your server.

## License

MIT.
