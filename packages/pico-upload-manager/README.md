# pico-upload-manager

An upload manager for pico:ui: the files of one place, e.g. the attachments of a record, to find, upload, download (also
as one ZIP or TAR.GZ), rename and delete. As a custom element, and as a component for React and Vue. No dependency but
picoui.

```sh
npm install pico-upload-manager picoui
```

```html
<script type="module">
  import 'pico-upload-manager/upload-manager';

  document.querySelector('ui-upload-manager').service = {
    list: async (signal) => { … }, // { name, size, date, url, author? }[]
    upload: async ({ file, signal, onProgress }) => { … },
    delete: async (name) => { … },
    rename: async (name, newName) => { … }, // optional
  };
</script>

<ui-upload-manager heading="Attachments"></ui-upload-manager>
```

```tsx
import { UploadManager } from 'pico-upload-manager/react';

<UploadManager heading="Attachments" service={service} />;
```

```vue
<script setup lang="ts">
import { UploadManager } from 'pico-upload-manager/vue';
</script>

<template>
  <UploadManager heading="Attachments" :service="service" />
</template>
```

- `upload-position="drawer"`: the dropzone in a drawer, not below the table.
- `upload-mode="staged"`: the uploaded files are added once the user confirms them (`commit`, `discard`).
- The theme and the language are those of the nearest `<ui-app-root>` (`AppRoot`). The translations:
  `pico-upload-manager/locales/de.json`, the namespace `uiUploadManager`.
- It needs exactly the version of `picoui` it was released with.

## License

MIT.
