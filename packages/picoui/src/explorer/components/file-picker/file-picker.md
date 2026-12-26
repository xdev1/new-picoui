# File picker

A dialog like a desktop's file picker, for your app's storage: places at its side, folders to move through, and files
to choose or to upload.

## Places

The `places` are at the picker's side: roots of your storage, or views over it like "Recent". The `service` lists
what is in a place and in its folders; with `search`, `upload` and `createFolder` the picker offers these too.

The element opens by `open` and tells the choice with `select`. In React and Vue, `useFilePicker()` gives a picker
to open from code: `pick()` resolves with what the user chose, or as canceled.

```html example
<ui-cluster>
  <ui-button type="button">Choose a file</ui-button>
  <ui-text>Chosen: <output>nothing yet</output></ui-text>
  <ui-file-picker></ui-file-picker>
</ui-cluster>
```

```ts example
import 'picoui/button';
import 'picoui/file-picker';

import { createFileService, places } from './server.js';

const picker = document.querySelector('ui-file-picker')!;
const output = document.querySelector('output')!;

picker.places = places;
picker.service = createFileService();

picker.addEventListener('select', (event) => {
  output.value = event.detail.entries.map((entry) => entry.name).join(', ');
});

document.querySelector('ui-button')!.addEventListener('click', () => {
  picker.open = true;
});
```

```tsx example
import { useState } from 'react';

import { Button, Cluster, Text, useFilePicker } from 'picoui/react';

import { createFileService, places } from './server.js';

const service = createFileService();

function Example() {
  const [chosen, setChosen] = useState('nothing yet');
  const picker = useFilePicker({ places, service });

  const choose = async () => {
    const answer = await picker.pick();

    if (!answer.canceled) {
      setChosen(answer.entries.map((entry) => entry.name).join(', '));
    }
  };

  return (
    <Cluster>
      <Button type="button" onClick={choose}>Choose a file</Button>
      <Text>Chosen: {chosen}</Text>
    </Cluster>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, Cluster, Text, useFilePicker } from 'picoui/vue';

import { createFileService, places } from './server.js';

const chosen = ref('nothing yet');
const picker = useFilePicker({ places, service: createFileService() });

async function choose() {
  const answer = await picker.pick();

  if (!answer.canceled) {
    chosen.value = answer.entries.map((entry) => entry.name).join(', ');
  }
}
</script>

<template>
  <Cluster>
    <Button type="button" @click="choose">Choose a file</Button>
    <Text>Chosen: {{ chosen }}</Text>
  </Cluster>
</template>
```

## Several files

With `multiple` a click chooses an entry and a second one takes it back. What is chosen stays chosen in another
folder and another place.

```html example
<ui-cluster>
  <ui-button type="button">Attach files</ui-button>
  <ui-text>Chosen: <output>nothing yet</output></ui-text>
  <ui-file-picker multiple heading="Attach files"></ui-file-picker>
</ui-cluster>
```

```ts example
import 'picoui/button';
import 'picoui/file-picker';

import { createFileService, places } from './server.js';

const picker = document.querySelector('ui-file-picker')!;
const output = document.querySelector('output')!;

picker.places = places;
picker.service = createFileService();

picker.addEventListener('select', (event) => {
  output.value = event.detail.entries.map((entry) => entry.name).join(', ');
});

document.querySelector('ui-button')!.addEventListener('click', () => {
  picker.open = true;
});
```

```tsx example
import { useState } from 'react';

import { Button, Cluster, Text, useFilePicker } from 'picoui/react';

import { createFileService, places } from './server.js';

const service = createFileService();

function Example() {
  const [chosen, setChosen] = useState('nothing yet');
  const picker = useFilePicker({
    places,
    service,
    multiple: true,
    heading: 'Attach files',
  });

  const choose = async () => {
    const answer = await picker.pick();

    if (!answer.canceled) {
      setChosen(answer.entries.map((entry) => entry.name).join(', '));
    }
  };

  return (
    <Cluster>
      <Button type="button" onClick={choose}>Attach files</Button>
      <Text>Chosen: {chosen}</Text>
    </Cluster>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, Cluster, Text, useFilePicker } from 'picoui/vue';

import { createFileService, places } from './server.js';

const chosen = ref('nothing yet');
const picker = useFilePicker({
  places,
  service: createFileService(),
  multiple: true,
  heading: 'Attach files',
});

async function choose() {
  const answer = await picker.pick();

  if (!answer.canceled) {
    chosen.value = answer.entries.map((entry) => entry.name).join(', ');
  }
}
</script>

<template>
  <Cluster>
    <Button type="button" @click="choose">Attach files</Button>
    <Text>Chosen: {{ chosen }}</Text>
  </Cluster>
</template>
```

## Type filters

The `filters` are the choices of the select below the entries: the files shown, and the files that can be uploaded.
The first one is chosen at the start.

```html example
<ui-cluster>
  <ui-button type="button">Choose a file</ui-button>
  <ui-text>Chosen: <output>nothing yet</output></ui-text>
  <ui-file-picker></ui-file-picker>
</ui-cluster>
```

```ts example
import 'picoui/button';
import 'picoui/file-picker';

import { createFileService, filters, places } from './server.js';

const picker = document.querySelector('ui-file-picker')!;
const output = document.querySelector('output')!;

picker.places = places;
picker.filters = filters;
picker.service = createFileService();

picker.addEventListener('select', (event) => {
  output.value = event.detail.entries.map((entry) => entry.name).join(', ');
});

document.querySelector('ui-button')!.addEventListener('click', () => {
  picker.open = true;
});
```

```tsx example
import { useState } from 'react';

import { Button, Cluster, Text, useFilePicker } from 'picoui/react';

import { createFileService, filters, places } from './server.js';

const service = createFileService();

function Example() {
  const [chosen, setChosen] = useState('nothing yet');
  const picker = useFilePicker({
    places,
    filters,
    service,
  });

  const choose = async () => {
    const answer = await picker.pick();

    if (!answer.canceled) {
      setChosen(answer.entries.map((entry) => entry.name).join(', '));
    }
  };

  return (
    <Cluster>
      <Button type="button" onClick={choose}>Choose a file</Button>
      <Text>Chosen: {chosen}</Text>
    </Cluster>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, Cluster, Text, useFilePicker } from 'picoui/vue';

import { createFileService, filters, places } from './server.js';

const chosen = ref('nothing yet');
const picker = useFilePicker({
  places,
  filters,
  service: createFileService(),
});

async function choose() {
  const answer = await picker.pick();

  if (!answer.canceled) {
    chosen.value = answer.entries.map((entry) => entry.name).join(', ');
  }
}
</script>

<template>
  <Cluster>
    <Button type="button" @click="choose">Choose a file</Button>
    <Text>Chosen: {{ chosen }}</Text>
  </Cluster>
</template>
```

## Views and preview

`view` is the view it opens with, `views` those the user may switch between. With `preview` a pane shows the entry
with the focus.

```html example
<ui-cluster>
  <ui-button type="button">Choose a picture</ui-button>
  <ui-text>Chosen: <output>nothing yet</output></ui-text>
  <ui-file-picker view="icons" place="pictures" preview heading="Choose a picture"></ui-file-picker>
</ui-cluster>
```

```ts example
import 'picoui/button';
import 'picoui/file-picker';

import { createFileService, places } from './server.js';

const picker = document.querySelector('ui-file-picker')!;
const output = document.querySelector('output')!;

picker.places = places;
picker.filters = [{ label: 'Images', accept: 'image/*' }];
picker.service = createFileService();

picker.addEventListener('select', (event) => {
  output.value = event.detail.entries.map((entry) => entry.name).join(', ');
});

document.querySelector('ui-button')!.addEventListener('click', () => {
  picker.open = true;
});
```

```tsx example
import { useState } from 'react';

import { Button, Cluster, Text, useFilePicker } from 'picoui/react';

import { createFileService, places } from './server.js';

const service = createFileService();

function Example() {
  const [chosen, setChosen] = useState('nothing yet');
  const picker = useFilePicker({
    places,
    service,
    filters: [{ label: 'Images', accept: 'image/*' }],
    view: 'icons',
    place: 'pictures',
    preview: true,
    heading: 'Choose a picture',
  });

  const choose = async () => {
    const answer = await picker.pick();

    if (!answer.canceled) {
      setChosen(answer.entries.map((entry) => entry.name).join(', '));
    }
  };

  return (
    <Cluster>
      <Button type="button" onClick={choose}>Choose a picture</Button>
      <Text>Chosen: {chosen}</Text>
    </Cluster>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, Cluster, Text, useFilePicker } from 'picoui/vue';

import { createFileService, places } from './server.js';

const chosen = ref('nothing yet');
const picker = useFilePicker({
  places,
  service: createFileService(),
  filters: [{ label: 'Images', accept: 'image/*' }],
  view: 'icons',
  place: 'pictures',
  preview: true,
  heading: 'Choose a picture',
});

async function choose() {
  const answer = await picker.pick();

  if (!answer.canceled) {
    chosen.value = answer.entries.map((entry) => entry.name).join(', ');
  }
}
</script>

<template>
  <Cluster>
    <Button type="button" @click="choose">Choose a picture</Button>
    <Text>Chosen: {{ chosen }}</Text>
  </Cluster>
</template>
```

## Own columns

`columns` are the columns of the details after the name: the picker's own by their id (`type`, `size`, `date`), and
your own, each with its text for an entry.

```html example
<ui-cluster>
  <ui-button type="button">Choose a file</ui-button>
  <ui-text>Chosen: <output>nothing yet</output></ui-text>
  <ui-file-picker place="documents"></ui-file-picker>
</ui-cluster>
```

```ts example
import type { FilePickerElement } from 'picoui';
import 'picoui/button';
import 'picoui/file-picker';

import { createFileService, places } from './server.js';

const picker = document.querySelector('ui-file-picker')!;
const output = document.querySelector('output')!;

const columns: FilePickerElement['columns'] = [
  'size',
  {
    id: 'age',
    label: 'Age',
    value: ({ date }) => (date === undefined ? '' : `${Math.round((Date.now() - date.getTime()) / 86_400_000)} days`),
    sortValue: ({ date }) => -(date?.getTime() ?? 0),
    align: 'end',
  },
];

picker.places = places;
picker.columns = columns;
picker.service = createFileService();

picker.addEventListener('select', (event) => {
  output.value = event.detail.entries.map((entry) => entry.name).join(', ');
});

document.querySelector('ui-button')!.addEventListener('click', () => {
  picker.open = true;
});
```

```tsx example
import { useState } from 'react';

import type { FilePickerOptions } from 'picoui/react';
import { Button, Cluster, Text, useFilePicker } from 'picoui/react';

import { createFileService, places } from './server.js';

const columns: FilePickerOptions['columns'] = [
  'size',
  {
    id: 'age',
    label: 'Age',
    value: ({ date }) => (date === undefined ? '' : `${Math.round((Date.now() - date.getTime()) / 86_400_000)} days`),
    sortValue: ({ date }) => -(date?.getTime() ?? 0),
    align: 'end',
  },
];

const service = createFileService();

function Example() {
  const [chosen, setChosen] = useState('nothing yet');
  const picker = useFilePicker({
    places,
    columns,
    service,
    place: 'documents',
  });

  const choose = async () => {
    const answer = await picker.pick();

    if (!answer.canceled) {
      setChosen(answer.entries.map((entry) => entry.name).join(', '));
    }
  };

  return (
    <Cluster>
      <Button type="button" onClick={choose}>Choose a file</Button>
      <Text>Chosen: {chosen}</Text>
    </Cluster>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { FilePickerOptions } from 'picoui/vue';
import { Button, Cluster, Text, useFilePicker } from 'picoui/vue';

import { createFileService, places } from './server.js';

const columns: FilePickerOptions['columns'] = [
  'size',
  {
    id: 'age',
    label: 'Age',
    value: ({ date }) => (date === undefined ? '' : `${Math.round((Date.now() - date.getTime()) / 86_400_000)} days`),
    sortValue: ({ date }) => -(date?.getTime() ?? 0),
    align: 'end',
  },
];

const chosen = ref('nothing yet');
const picker = useFilePicker({
  places,
  columns,
  service: createFileService(),
  place: 'documents',
});

async function choose() {
  const answer = await picker.pick();

  if (!answer.canceled) {
    chosen.value = answer.entries.map((entry) => entry.name).join(', ');
  }
}
</script>

<template>
  <Cluster>
    <Button type="button" @click="choose">Choose a file</Button>
    <Text>Chosen: {{ chosen }}</Text>
  </Cluster>
</template>
```

## Choosing a folder

With `mode="folders"` the user chooses a folder: one of the list, or with none chosen the folder shown. The files
are dimmed, and there is no upload.

```html example
<ui-cluster>
  <ui-button type="button">Move to…</ui-button>
  <ui-text>Chosen: <output>nothing yet</output></ui-text>
  <ui-file-picker mode="folders" place="documents" heading="Move to"></ui-file-picker>
</ui-cluster>
```

```ts example
import 'picoui/button';
import 'picoui/file-picker';

import { createFileService, places } from './server.js';

const picker = document.querySelector('ui-file-picker')!;
const output = document.querySelector('output')!;

picker.places = places;
picker.service = createFileService();

picker.addEventListener('select', (event) => {
  output.value = event.detail.entries.map((entry) => entry.name).join(', ');
});

document.querySelector('ui-button')!.addEventListener('click', () => {
  picker.open = true;
});
```

```tsx example
import { useState } from 'react';

import { Button, Cluster, Text, useFilePicker } from 'picoui/react';

import { createFileService, places } from './server.js';

const service = createFileService();

function Example() {
  const [chosen, setChosen] = useState('nothing yet');
  const picker = useFilePicker({
    places,
    service,
    mode: 'folders',
    place: 'documents',
    heading: 'Move to',
  });

  const choose = async () => {
    const answer = await picker.pick();

    if (!answer.canceled) {
      setChosen(answer.entries.map((entry) => entry.name).join(', '));
    }
  };

  return (
    <Cluster>
      <Button type="button" onClick={choose}>Move to…</Button>
      <Text>Chosen: {chosen}</Text>
    </Cluster>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, Cluster, Text, useFilePicker } from 'picoui/vue';

import { createFileService, places } from './server.js';

const chosen = ref('nothing yet');
const picker = useFilePicker({
  places,
  service: createFileService(),
  mode: 'folders',
  place: 'documents',
  heading: 'Move to',
});

async function choose() {
  const answer = await picker.pick();

  if (!answer.canceled) {
    chosen.value = answer.entries.map((entry) => entry.name).join(', ');
  }
}
</script>

<template>
  <Cluster>
    <Button type="button" @click="choose">Move to…</Button>
    <Text>Chosen: {{ chosen }}</Text>
  </Cluster>
</template>
```

## Plain

Without places there is no side, and a service with only `list` leaves out the upload and "New folder"; the
picker then searches the names of the entries shown. One view: no buttons to switch.

```html example
<ui-cluster>
  <ui-button type="button">Choose a template</ui-button>
  <ui-text>Chosen: <output>nothing yet</output></ui-text>
  <ui-file-picker view="list" heading="Choose a template"></ui-file-picker>
</ui-cluster>
```

```ts example
import type { FilePickerService } from 'picoui';
import 'picoui/button';
import 'picoui/file-picker';

import { createFileService } from './server.js';

const picker = document.querySelector('ui-file-picker')!;
const output = document.querySelector('output')!;

const { list } = createFileService();

// Only a list: the files of one place, whatever is asked.
const templates: FilePickerService = {
  list: (request) => list({ ...request, place: 'documents' }),
};

picker.views = ['list'];
picker.service = templates;

picker.addEventListener('select', (event) => {
  output.value = event.detail.entries.map((entry) => entry.name).join(', ');
});

document.querySelector('ui-button')!.addEventListener('click', () => {
  picker.open = true;
});
```

```tsx example
import { useState } from 'react';

import type { FilePickerService } from 'picoui/react';
import { Button, Cluster, Text, useFilePicker } from 'picoui/react';

import { createFileService } from './server.js';

const { list } = createFileService();

// Only a list: the files of one place, whatever is asked.
const templates: FilePickerService = {
  list: (request) => list({ ...request, place: 'documents' }),
};

function Example() {
  const [chosen, setChosen] = useState('nothing yet');
  const picker = useFilePicker({
    service: templates,
    views: ['list'],
    view: 'list',
    heading: 'Choose a template',
  });

  const choose = async () => {
    const answer = await picker.pick();

    if (!answer.canceled) {
      setChosen(answer.entries.map((entry) => entry.name).join(', '));
    }
  };

  return (
    <Cluster>
      <Button type="button" onClick={choose}>Choose a template</Button>
      <Text>Chosen: {chosen}</Text>
    </Cluster>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import type { FilePickerService } from 'picoui/vue';
import { Button, Cluster, Text, useFilePicker } from 'picoui/vue';

import { createFileService } from './server.js';

const { list } = createFileService();

// Only a list: the files of one place, whatever is asked.
const templates: FilePickerService = {
  list: (request) => list({ ...request, place: 'documents' }),
};

const chosen = ref('nothing yet');
const picker = useFilePicker({
  service: templates,
  views: ['list'],
  view: 'list',
  heading: 'Choose a template',
});

async function choose() {
  const answer = await picker.pick();

  if (!answer.canceled) {
    chosen.value = answer.entries.map((entry) => entry.name).join(', ');
  }
}
</script>

<template>
  <Cluster>
    <Button type="button" @click="choose">Choose a template</Button>
    <Text>Chosen: {{ chosen }}</Text>
  </Cluster>
</template>
```

## Per opening

`pick()` takes options too, on top of the hook's, for that opening only: one picker for several buttons, each with
its place.

```tsx example only
import { useState } from 'react';

import { Button, Cluster, Text, useFilePicker } from 'picoui/react';

import { createFileService, places } from './server.js';

const service = createFileService();

function Example() {
  const [chosen, setChosen] = useState('nothing yet');
  const picker = useFilePicker({ places, service });

  const choose = async (place: string) => {
    const answer = await picker.pick({ place });

    if (!answer.canceled) {
      setChosen(answer.entries.map((entry) => entry.name).join(', '));
    }
  };

  return (
    <Cluster>
      <Button type="button" onClick={() => choose('documents')}>Attach a document</Button>
      <Button type="button" onClick={() => choose('pictures')}>Attach a picture</Button>
      <Text>Chosen: {chosen}</Text>
    </Cluster>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Button, Cluster, Text, useFilePicker } from 'picoui/vue';

import { createFileService, places } from './server.js';

const chosen = ref('nothing yet');
const picker = useFilePicker({ places, service: createFileService() });

async function choose(place: string) {
  const answer = await picker.pick({ place });

  if (!answer.canceled) {
    chosen.value = answer.entries.map((entry) => entry.name).join(', ');
  }
}
</script>

<template>
  <Cluster>
    <Button type="button" @click="choose('documents')">Attach a document</Button>
    <Button type="button" @click="choose('pictures')">Attach a picture</Button>
    <Text>Chosen: {{ chosen }}</Text>
  </Cluster>
</template>
```
