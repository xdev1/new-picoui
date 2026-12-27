# Pagination

The pages of a list too long for one: previous, the page numbers, next. The app gives the numbers and shows the
page's items itself.

## Pages

`total` is how many items there are, `page-size` how many a page has (25 by default), `page` the page shown. The
element works out the pages, and goes to the one the user chooses.

```html example
<ui-pagination page="3" page-size="10" total="137"></ui-pagination>
```

```tsx example
import { Pagination } from 'picoui/react';

<Pagination page={3} pageSize={10} total={137} />;
```

```vue example
<script setup lang="ts">
import { Pagination } from 'picoui/vue';
</script>

<template>
  <Pagination :page="3" :page-size="10" :total="137" />
</template>
```

## Following the choice

The app learns what the user chose and shows that page's items.

```html example
<ui-stack>
  <ui-text class="app-shown">Items 1 to 10</ui-text>
  <ui-pagination page-size="10" total="137"></ui-pagination>
</ui-stack>
```

```ts example
import 'picoui/pagination';
import 'picoui/stack';
import 'picoui/text';

const pagination = document.querySelector('ui-pagination')!;
const text = document.querySelector('.app-shown')!;

pagination.addEventListener('change', (event) => {
  const { page, pageSize } = event.detail;
  const first = (page - 1) * pageSize + 1;

  text.textContent = `Items ${first} to ${Math.min(first + pageSize - 1, pagination.total)}`;
});
```

```tsx example
import { useState } from 'react';

import { Pagination, Stack, Text } from 'picoui/react';

function Example() {
  const [page, setPage] = useState(1);
  const first = (page - 1) * 10 + 1;

  return (
    <Stack>
      <Text>
        Items {first} to {Math.min(first + 9, 137)}
      </Text>
      <Pagination page={page} pageSize={10} total={137} onChange={setPage} />
    </Stack>
  );
}
```

```vue example
<script setup lang="ts">
import { computed, ref } from 'vue';

import { Pagination, Stack, Text } from 'picoui/vue';

const page = ref(1);
const first = computed(() => (page.value - 1) * 10 + 1);
</script>

<template>
  <Stack>
    <Text>Items {{ first }} to {{ Math.min(first + 9, 137) }}</Text>
    <Pagination v-model:page="page" :page-size="10" :total="137" />
  </Stack>
</template>
```

## Range and page size

`show-range` adds the range of the items shown at the start. With page sizes to choose from, a menu of them is at the
end; another size keeps the first item shown on its page.

```html example
<ui-pagination page="2" page-size="25" total="137" show-range></ui-pagination>
```

```ts example
import 'picoui/pagination';

document.querySelector('ui-pagination')!.pageSizeOptions = [10, 25, 50];
```

```tsx example
import { Pagination } from 'picoui/react';

<Pagination total={137} pageSizeOptions={[10, 25, 50]} showRange />;
```

```vue example
<script setup lang="ts">
import { Pagination } from 'picoui/vue';
</script>

<template>
  <Pagination :total="137" :page-size-options="[10, 25, 50]" show-range />
</template>
```

## Compact and minimal

The `appearance`: `numbers` (the default), `compact` ("3 of 14" in the numbers' place; a pagination with numbers
switches to it by itself where it is narrow) or `minimal`, only previous and next, as wide as they are.

```html example
<ui-stack>
  <ui-pagination appearance="compact" page="3" page-size="10" total="137"></ui-pagination>
  <ui-pagination appearance="minimal" page="3" page-size="10" total="137" show-range></ui-pagination>
</ui-stack>
```

```tsx example
import { Pagination, Stack } from 'picoui/react';

<Stack>
  <Pagination appearance="compact" page={3} pageSize={10} total={137} />
  <Pagination appearance="minimal" page={3} pageSize={10} total={137} showRange />
</Stack>;
```

```vue example
<script setup lang="ts">
import { Pagination, Stack } from 'picoui/vue';
</script>

<template>
  <Stack>
    <Pagination appearance="compact" :page="3" :page-size="10" :total="137" />
    <Pagination appearance="minimal" :page="3" :page-size="10" :total="137" show-range />
  </Stack>
</template>
```

## Loading a page

An app that loads a page before it shows it keeps the page that is shown, and sets `loading` meanwhile: a ring
turns around the page the user chose.

```html example
<ui-pagination page-size="10" total="137"></ui-pagination>
```

```ts example
import 'picoui/pagination';

const pagination = document.querySelector('ui-pagination')!;

pagination.addEventListener('change', (event) => {
  // The page stays until its items are there.
  event.preventDefault();
  pagination.loading = true;

  setTimeout(() => {
    pagination.page = event.detail.page;
    pagination.loading = false;
  }, 1500);
});
```

```tsx example
import { useState } from 'react';

import { Pagination } from 'picoui/react';

function Example() {
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  // The page stays until its items are there: the state changes only then.
  const load = (chosen: number) => {
    setLoading(true);

    setTimeout(() => {
      setPage(chosen);
      setLoading(false);
    }, 1500);
  };

  return <Pagination page={page} pageSize={10} total={137} loading={loading} onChange={load} />;
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { Pagination } from 'picoui/vue';

const page = ref(1);
const loading = ref(false);

// The page stays until its items are there: the model changes only then.
function load(chosen: number) {
  loading.value = true;

  setTimeout(() => {
    page.value = chosen;
    loading.value = false;
  }, 1500);
}
</script>

<template>
  <Pagination :page="page" :page-size="10" :total="137" :loading="loading" @update:page="load" />
</template>
```

## In another language

The texts ("25 per page", the buttons' names) and the numbers' format are the provider's.

```html example
<ui-app-root>
  <ui-pagination page="2" page-size="25" total="1370" show-range></ui-pagination>
</ui-app-root>
```

```ts example
import 'picoui/pagination';

import { germanI18n } from '../../i18n.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;
document.querySelector('ui-pagination')!.pageSizeOptions = [10, 25, 50];
```

```tsx example
import { AppRoot, Pagination } from 'picoui/react';

import { germanI18n } from '../../i18n.js';

<AppRoot i18n={germanI18n}>
  <Pagination page={2} pageSize={25} total={1370} pageSizeOptions={[10, 25, 50]} showRange />
</AppRoot>;
```

```vue example
<script setup lang="ts">
import { AppRoot, Pagination } from 'picoui/vue';

import { germanI18n } from '../../i18n.js';
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <Pagination :page="2" :page-size="25" :total="1370" :page-size-options="[10, 25, 50]" show-range />
  </AppRoot>
</template>
```
