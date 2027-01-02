# Data table

Rows from a source, a page at a time: with search, sorting, filters, actions, editing and groups, each only when it is
asked for. The columns and the rest of a table's parts are in its controller, its look is in the attributes.

## Source and columns

The least a table needs: a `source` and `columns`. `localSource()` is one over a list. A column shows the field of its
`key`, which also gives the header.

```html example
<ui-data-table page-size="5"></ui-data-table>
```

```ts example
import { createDataTableController, localSource } from 'picoui';
import 'picoui/data-table';

import { employees } from './data.js';

document.querySelector('ui-data-table')!.controller = createDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
});
```

```tsx example
import { DataTable, localSource, useDataTableController } from 'picoui/react';

import { employees } from './data.js';

const source = localSource(employees, { search: [] });

function Example() {
  const controller = useDataTableController({
    source,
    columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
  });

  return <DataTable controller={controller} pageSize={5} />;
}
```

```vue example
<script setup lang="ts">
import { DataTable, localSource, useDataTableController } from 'picoui/vue';

import { employees } from './data.js';

const controller = useDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
});
</script>

<template>
  <DataTable :controller="controller" :page-size="5" />
</template>
```

## Cells

A column's `render` gives a cell its content: a text or a node (Vue: or the table's slot `cell-<key>`). The `header`, the `width` (a share of the free room, or
a CSS length) and the `align` are its own too.

```html example
<ui-data-table page-size="5"></ui-data-table>
```

```ts example
import { createDataTableController, localSource } from 'picoui';
import 'picoui/badge';
import 'picoui/data-table';

import { employees } from './data.js';

document.querySelector('ui-data-table')!.controller = createDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [
    { key: 'name', width: 2 },
    {
      key: 'salary',
      header: 'Salary (EUR)',
      align: 'end',
      render: ({ salary }) => salary.toLocaleString(),
    },
    {
      key: 'active',
      header: 'Status',
      width: '8rem',
      render: ({ active }) => {
        const badge = document.createElement('ui-badge');

        badge.tone = active ? 'success' : 'neutral';
        badge.textContent = active ? 'Active' : 'Inactive';

        return badge;
      },
    },
  ],
});
```

```tsx example
import { Badge, DataTable, localSource, useDataTableController } from 'picoui/react';

import { employees } from './data.js';

const source = localSource(employees, { search: [] });

function Example() {
  const controller = useDataTableController({
    source,
    columns: [
      { key: 'name', width: 2 },
      {
        key: 'salary',
        header: 'Salary (EUR)',
        align: 'end',
        render: ({ salary }) => salary.toLocaleString(),
      },
      {
        key: 'active',
        header: 'Status',
        width: '8rem',
        render: ({ active }) => <Badge tone={active ? 'success' : 'neutral'}>{active ? 'Active' : 'Inactive'}</Badge>,
      },
    ],
  });

  return <DataTable controller={controller} pageSize={5} />;
}
```

```vue example
<script setup lang="ts">
import { Badge, DataTable, localSource, useDataTableController } from 'picoui/vue';

import { employees } from './data.js';

const controller = useDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [
    { key: 'name', width: 2 },
    {
      key: 'salary',
      header: 'Salary (EUR)',
      align: 'end',
      render: ({ salary }) => salary.toLocaleString(),
    },
    {
      key: 'active',
      header: 'Status',
      width: '8rem',
    },
  ],
});
</script>

<template>
  <DataTable :controller="controller" :page-size="5">
    <template #cell-active="{ row }">
      <Badge :tone="row.active ? 'success' : 'neutral'">{{ row.active ? 'Active' : 'Inactive' }}</Badge>
    </template>
  </DataTable>
</template>
```

## Search and sorting

`searchable` shows the search field; the source says which fields it looks in. The header of a `sortable` column sorts.
A `title` is above the table; `reloadable` and `show-total` add a button and the number of rows.

```html example
<ui-data-table searchable reloadable show-total page-size="5"></ui-data-table>
```

```ts example
import { createDataTableController, localSource } from 'picoui';
import 'picoui/data-table';

import { employees } from './data.js';

document.querySelector('ui-data-table')!.controller = createDataTableController({
  title: 'Employees',
  source: localSource(employees, { search: ['name', 'city'] }),
  defaultSort: { key: 'name', direction: 'asc' },
  columns: [
    { key: 'name', sortable: true },
    { key: 'department', sortable: true },
    { key: 'city', sortable: true },
  ],
});
```

```tsx example
import { DataTable, localSource, useDataTableController } from 'picoui/react';

import { employees } from './data.js';

const source = localSource(employees, { search: ['name', 'city'] });

function Example() {
  const controller = useDataTableController({
    title: 'Employees',
    source,
    defaultSort: { key: 'name', direction: 'asc' },
    columns: [
      { key: 'name', sortable: true },
      { key: 'department', sortable: true },
      { key: 'city', sortable: true },
    ],
  });

  return <DataTable controller={controller} searchable reloadable showTotal pageSize={5} />;
}
```

```vue example
<script setup lang="ts">
import { DataTable, localSource, useDataTableController } from 'picoui/vue';

import { employees } from './data.js';

const controller = useDataTableController({
  title: 'Employees',
  source: localSource(employees, { search: ['name', 'city'] }),
  defaultSort: { key: 'name', direction: 'asc' },
  columns: [
    { key: 'name', sortable: true },
    { key: 'department', sortable: true },
    { key: 'city', sortable: true },
  ],
});
</script>

<template>
  <DataTable :controller="controller" searchable reloadable show-total :page-size="5" />
</template>
```

## Start page and search

`defaultPage` and `defaultSearch` say where a table starts, e.g. as the page's address has it. The search field shows
the text.

```html example
<ui-data-table searchable page-size="5"></ui-data-table>
```

```ts example
import { createDataTableController, localSource } from 'picoui';
import 'picoui/data-table';

import { employees } from './data.js';

document.querySelector('ui-data-table')!.controller = createDataTableController({
  source: localSource(employees, { search: ['name', 'city'] }),
  defaultPage: 2,
  defaultSearch: 'a',
  columns: [{ key: 'name' }, { key: 'city' }],
});
```

```tsx example
import { DataTable, localSource, useDataTableController } from 'picoui/react';

import { employees } from './data.js';

const source = localSource(employees, { search: ['name', 'city'] });

function Example() {
  const controller = useDataTableController({
    source,
    defaultPage: 2,
    defaultSearch: 'a',
    columns: [{ key: 'name' }, { key: 'city' }],
  });

  return <DataTable controller={controller} searchable pageSize={5} />;
}
```

```vue example
<script setup lang="ts">
import { DataTable, localSource, useDataTableController } from 'picoui/vue';

import { employees } from './data.js';

const controller = useDataTableController({
  source: localSource(employees, { search: ['name', 'city'] }),
  defaultPage: 2,
  defaultSearch: 'a',
  columns: [{ key: 'name' }, { key: 'city' }],
});
</script>

<template>
  <DataTable :controller="controller" searchable :page-size="5" />
</template>
```

## Server

A `source` can be any function: it gets the page, the search, the sorting and the filters as a query, and returns the
rows with their total. Here a made-up server does it with `localPage()`; a search for "fail" fails.

```html example
<ui-data-table searchable page-size="5"></ui-data-table>
```

```ts example
import { createDataTableController } from 'picoui';
import 'picoui/data-table';

import { loadEmployees } from './data.js';

document.querySelector('ui-data-table')!.controller = createDataTableController({
  source: (query, signal) => loadEmployees(query, signal),
  columns: [
    { key: 'name', sortable: true },
    { key: 'department', sortable: true },
    { key: 'city', sortable: true },
  ],
});
```

```tsx example
import { DataTable, useDataTableController } from 'picoui/react';

import { loadEmployees } from './data.js';

function Example() {
  const controller = useDataTableController({
    source: loadEmployees,
    columns: [
      { key: 'name', sortable: true },
      { key: 'department', sortable: true },
      { key: 'city', sortable: true },
    ],
  });

  return <DataTable controller={controller} searchable pageSize={5} />;
}
```

```vue example
<script setup lang="ts">
import { DataTable, useDataTableController } from 'picoui/vue';

import { loadEmployees } from './data.js';

const controller = useDataTableController({
  source: loadEmployees,
  columns: [
    { key: 'name', sortable: true },
    { key: 'department', sortable: true },
    { key: 'city', sortable: true },
  ],
});
</script>

<template>
  <DataTable :controller="controller" searchable :page-size="5" />
</template>
```

## Filters

The `filters` are in a drawer at the edge of the window, which a button of the toolbar opens. Each one's key is the
field of the row it filters by. A table that is itself in a modal dialog or drawer opens them in itself instead.

```html example
<ui-data-table page-size="5"></ui-data-table>
```

```ts example
import {
  booleanFilter,
  createDataTableController,
  dateRangeFilter,
  localSource,
  numberRangeFilter,
  selectFilter,
  textFilter,
} from 'picoui';
import 'picoui/data-table';

import { departments, employees } from './data.js';

document.querySelector('ui-data-table')!.controller = createDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [
    { key: 'name' },
    { key: 'department' },
    { key: 'started' },
    { key: 'salary' },
  ],
  filters: {
    name: textFilter({ matchModes: true }),
    department: selectFilter({ options: departments, multiple: true }),
    started: dateRangeFilter(),
    salary: numberRangeFilter(),
    active: { label: 'Active', filter: booleanFilter() },
  },
});
```

```tsx example
import {
  booleanFilter,
  DataTable,
  dateRangeFilter,
  localSource,
  numberRangeFilter,
  selectFilter,
  textFilter,
  useDataTableController,
} from 'picoui/react';

import { departments, employees } from './data.js';

const source = localSource(employees, { search: [] });

function Example() {
  const controller = useDataTableController({
    source,
    columns: [
      { key: 'name' },
      { key: 'department' },
      { key: 'started' },
      { key: 'salary' },
    ],
    filters: {
      name: textFilter({ matchModes: true }),
      department: selectFilter({ options: departments, multiple: true }),
      started: dateRangeFilter(),
      salary: numberRangeFilter(),
      active: { label: 'Active', filter: booleanFilter() },
    },
  });

  return <DataTable controller={controller} pageSize={5} />;
}
```

```vue example
<script setup lang="ts">
import {
  booleanFilter,
  DataTable,
  dateRangeFilter,
  localSource,
  numberRangeFilter,
  selectFilter,
  textFilter,
  useDataTableController,
} from 'picoui/vue';

import { departments, employees } from './data.js';

const controller = useDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [
    { key: 'name' },
    { key: 'department' },
    { key: 'started' },
    { key: 'salary' },
  ],
  filters: {
    name: textFilter({ matchModes: true }),
    department: selectFilter({ options: departments, multiple: true }),
    started: dateRangeFilter(),
    salary: numberRangeFilter(),
    active: { label: 'Active', filter: booleanFilter() },
  },
});
</script>

<template>
  <DataTable :controller="controller" :page-size="5" />
</template>
```

With `filter-placement="table"` the filters are a drawer over the table itself, with no layer of its own: what a table
in a dialog does by default.

```html example
<ui-data-table filter-placement="table" page-size="5"></ui-data-table>
```

```ts example
import {
  booleanFilter,
  createDataTableController,
  dateRangeFilter,
  localSource,
  numberRangeFilter,
  selectFilter,
  textFilter,
} from 'picoui';
import 'picoui/data-table';

import { departments, employees } from './data.js';

document.querySelector('ui-data-table')!.controller = createDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [
    { key: 'name' },
    { key: 'department' },
    { key: 'started' },
    { key: 'salary' },
  ],
  filters: {
    name: textFilter({ matchModes: true }),
    department: selectFilter({ options: departments, multiple: true }),
    started: dateRangeFilter(),
    salary: numberRangeFilter(),
    active: { label: 'Active', filter: booleanFilter() },
  },
});
```

```tsx example
import {
  booleanFilter,
  DataTable,
  dateRangeFilter,
  localSource,
  numberRangeFilter,
  selectFilter,
  textFilter,
  useDataTableController,
} from 'picoui/react';

import { departments, employees } from './data.js';

const source = localSource(employees, { search: [] });

function Example() {
  const controller = useDataTableController({
    source,
    columns: [
      { key: 'name' },
      { key: 'department' },
      { key: 'started' },
      { key: 'salary' },
    ],
    filters: {
      name: textFilter({ matchModes: true }),
      department: selectFilter({ options: departments, multiple: true }),
      started: dateRangeFilter(),
      salary: numberRangeFilter(),
      active: { label: 'Active', filter: booleanFilter() },
    },
  });

  return <DataTable controller={controller} filterPlacement="table" pageSize={5} />;
}
```

```vue example
<script setup lang="ts">
import {
  booleanFilter,
  DataTable,
  dateRangeFilter,
  localSource,
  numberRangeFilter,
  selectFilter,
  textFilter,
  useDataTableController,
} from 'picoui/vue';

import { departments, employees } from './data.js';

const controller = useDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [
    { key: 'name' },
    { key: 'department' },
    { key: 'started' },
    { key: 'salary' },
  ],
  filters: {
    name: textFilter({ matchModes: true }),
    department: selectFilter({ options: departments, multiple: true }),
    started: dateRangeFilter(),
    salary: numberRangeFilter(),
    active: { label: 'Active', filter: booleanFilter() },
  },
});
</script>

<template>
  <DataTable :controller="controller" filter-placement="table" :page-size="5" />
</template>
```

And with `filter-placement="dialog"` they are a dialog in the middle of the window.

```html example
<ui-data-table filter-placement="dialog" page-size="5"></ui-data-table>
```

```ts example
import {
  booleanFilter,
  createDataTableController,
  dateRangeFilter,
  localSource,
  numberRangeFilter,
  selectFilter,
  textFilter,
} from 'picoui';
import 'picoui/data-table';

import { departments, employees } from './data.js';

document.querySelector('ui-data-table')!.controller = createDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [
    { key: 'name' },
    { key: 'department' },
    { key: 'started' },
    { key: 'salary' },
  ],
  filters: {
    name: textFilter({ matchModes: true }),
    department: selectFilter({ options: departments, multiple: true }),
    started: dateRangeFilter(),
    salary: numberRangeFilter(),
    active: { label: 'Active', filter: booleanFilter() },
  },
});
```

```tsx example
import {
  booleanFilter,
  DataTable,
  dateRangeFilter,
  localSource,
  numberRangeFilter,
  selectFilter,
  textFilter,
  useDataTableController,
} from 'picoui/react';

import { departments, employees } from './data.js';

const source = localSource(employees, { search: [] });

function Example() {
  const controller = useDataTableController({
    source,
    columns: [
      { key: 'name' },
      { key: 'department' },
      { key: 'started' },
      { key: 'salary' },
    ],
    filters: {
      name: textFilter({ matchModes: true }),
      department: selectFilter({ options: departments, multiple: true }),
      started: dateRangeFilter(),
      salary: numberRangeFilter(),
      active: { label: 'Active', filter: booleanFilter() },
    },
  });

  return <DataTable controller={controller} filterPlacement="dialog" pageSize={5} />;
}
```

```vue example
<script setup lang="ts">
import {
  booleanFilter,
  DataTable,
  dateRangeFilter,
  localSource,
  numberRangeFilter,
  selectFilter,
  textFilter,
  useDataTableController,
} from 'picoui/vue';

import { departments, employees } from './data.js';

const controller = useDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [
    { key: 'name' },
    { key: 'department' },
    { key: 'started' },
    { key: 'salary' },
  ],
  filters: {
    name: textFilter({ matchModes: true }),
    department: selectFilter({ options: departments, multiple: true }),
    started: dateRangeFilter(),
    salary: numberRangeFilter(),
    active: { label: 'Active', filter: booleanFilter() },
  },
});
</script>

<template>
  <DataTable :controller="controller" filter-placement="dialog" :page-size="5" />
</template>
```

## Filters by an id

`autocompleteFilter()` loads its options while the user types, and the source gets their values, here ids. A default or a
saved filter has only the ids: `optionsOf` gives their options, so the table shows the names.

```html example
<ui-data-table page-size="5"></ui-data-table>
```

```ts example
import { autocompleteFilter, createDataTableController, localSource } from 'picoui';
import 'picoui/data-table';

import { employees, peopleById, searchPeople } from './data.js';

document.querySelector('ui-data-table')!.controller = createDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [
    { key: 'name' },
    { key: 'department' },
    { key: 'city' },
  ],
  filters: {
    id: {
      label: 'Person',
      filter: autocompleteFilter({
        load: searchPeople,
        optionsOf: peopleById,
        multiple: true,
      }),
    },
  },
  defaultFilters: { id: [employees[0]!.id] },
});
```

```tsx example
import { autocompleteFilter, DataTable, localSource, useDataTableController } from 'picoui/react';

import { employees, peopleById, searchPeople } from './data.js';

const source = localSource(employees, { search: [] });

function Example() {
  const controller = useDataTableController({
    source,
    columns: [
      { key: 'name' },
      { key: 'department' },
      { key: 'city' },
    ],
    filters: {
      id: {
        label: 'Person',
        filter: autocompleteFilter({
          load: searchPeople,
          optionsOf: peopleById,
          multiple: true,
        }),
      },
    },
    defaultFilters: { id: [employees[0]!.id] },
  });

  return <DataTable controller={controller} pageSize={5} />;
}
```

```vue example
<script setup lang="ts">
import { autocompleteFilter, DataTable, localSource, useDataTableController } from 'picoui/vue';

import { employees, peopleById, searchPeople } from './data.js';

const controller = useDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [
    { key: 'name' },
    { key: 'department' },
    { key: 'city' },
  ],
  filters: {
    id: {
      label: 'Person',
      filter: autocompleteFilter({
        load: searchPeople,
        optionsOf: peopleById,
        multiple: true,
      }),
    },
  },
  defaultFilters: { id: [employees[0]!.id] },
});
</script>

<template>
  <DataTable :controller="controller" :page-size="5" />
</template>
```

## Saved filters

With `savedFilters`, the user can save the filters under a name. Where they are stored is the app's: here only in memory.

```html example
<ui-data-table page-size="5"></ui-data-table>
```

```ts example
import type { SavedFilter } from 'picoui';
import { createDataTableController, localSource, selectFilter } from 'picoui';
import 'picoui/data-table';

import { departments, employees } from './data.js';

const table = document.querySelector('ui-data-table')!;

function show(items: readonly SavedFilter[]) {
  table.savedFilters = {
    items,
    save: async (name, filters) =>
      show([
        ...items,
        {
          id: crypto.randomUUID(),
          name,
          filters,
        },
      ]),
    remove: (id) => show(items.filter((item) => item.id !== id)),
  };
}

show([{
  id: 'builders',
  name: 'Who builds it',
  filters: { department: ['Engineering', 'Design'] },
}]);

table.controller = createDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
  filters: {
    department: selectFilter({ options: departments, multiple: true }),
  },
});
```

```tsx example
import { useMemo, useState } from 'react';

import type { SavedFilter, SavedFilters } from 'picoui/react';
import { DataTable, localSource, selectFilter, useDataTableController } from 'picoui/react';

import { departments, employees } from './data.js';

const source = localSource(employees, { search: [] });

function Example() {
  const [items, setItems] = useState<readonly SavedFilter[]>([
    {
      id: 'builders',
      name: 'Who builds it',
      filters: { department: ['Engineering', 'Design'] },
    },
  ]);

  const savedFilters = useMemo<SavedFilters>(
    () => ({
      items,
      save: async (name, filters) =>
        setItems([
          ...items,
          {
            id: crypto.randomUUID(),
            name,
            filters,
          },
        ]),
      remove: (id) => setItems(items.filter((item) => item.id !== id)),
    }),
    [items],
  );

  const controller = useDataTableController({
    source,
    columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
    filters: {
      department: selectFilter({ options: departments, multiple: true }),
    },
  });

  return <DataTable controller={controller} savedFilters={savedFilters} pageSize={5} />;
}
```

```vue example
<script setup lang="ts">
import { computed, ref } from 'vue';

import type { SavedFilter, SavedFilters } from 'picoui/vue';
import { DataTable, localSource, selectFilter, useDataTableController } from 'picoui/vue';

import { departments, employees } from './data.js';

const items = ref<SavedFilter[]>([
  {
    id: 'builders',
    name: 'Who builds it',
    filters: { department: ['Engineering', 'Design'] },
  },
]);

const savedFilters = computed<SavedFilters>(() => ({
  items: items.value,
  save: async (name, filters) => {
    items.value = [
      ...items.value,
      {
        id: crypto.randomUUID(),
        name,
        filters,
      },
    ];
  },
  remove: (id) => {
    items.value = items.value.filter((item) => item.id !== id);
  },
}));

const controller = useDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
  filters: {
    department: selectFilter({ options: departments, multiple: true }),
  },
});
</script>

<template>
  <DataTable :controller="controller" :saved-filters="savedFilters" :page-size="5" />
</template>
```

## Actions

A `generalAction()` is a button of the toolbar, a `singleRowAction()` one at the end of each row; the `default` one is
also a double click on the row. An entry of the type `menu` has more of them.

```html example
<ui-data-table page-size="5"></ui-data-table>
<p>Chosen: <output>nothing yet</output></p>
```

```ts example
import { createDataTableController, generalAction, localSource, singleRowAction } from 'picoui';
import 'picoui/data-table';

import { icons } from '../../icons.js';
import type { Employee } from './data.js';
import { employees } from './data.js';

const output = document.querySelector('output')!;

const choose = (text: string) => {
  output.value = text;
};

document.querySelector('ui-data-table')!.controller = createDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
  actions: [
    generalAction('export', () => choose('Export'), {
      label: 'Export',
      variant: 'subtle',
    }),
    singleRowAction('edit', (row: Employee) => choose(`Edit ${row.name}`), {
      icon: icons.edit,
      tip: 'Edit',
      default: true,
    }),
    {
      type: 'menu',
      key: 'more',
      icon: icons.dots,
      tip: 'More',
      chevron: false,
      actions: [
        singleRowAction('copy', (row: Employee) => choose(`Copy ${row.name}`), {
          label: 'Copy',
        }),
        { type: 'separator' },
        singleRowAction('delete', (row: Employee) => choose(`Delete ${row.name}`), {
          label: 'Delete',
          danger: true,
        }),
      ],
    },
  ],
});
```

```tsx example
import { useState } from 'react';

import { DataTable, generalAction, localSource, singleRowAction, useDataTableController } from 'picoui/react';

import { icons } from '../../icons.js';
import type { Employee } from './data.js';
import { employees } from './data.js';

const source = localSource(employees, { search: [] });

function Example() {
  const [chosen, setChosen] = useState('nothing yet');

  const controller = useDataTableController({
    source,
    columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
    actions: [
      generalAction('export', () => setChosen('Export'), {
        label: 'Export',
        variant: 'subtle',
      }),
      singleRowAction('edit', (row: Employee) => setChosen(`Edit ${row.name}`), {
        icon: icons.edit,
        tip: 'Edit',
        default: true,
      }),
      {
        type: 'menu',
        key: 'more',
        icon: icons.dots,
        tip: 'More',
        chevron: false,
        actions: [
          singleRowAction('copy', (row: Employee) => setChosen(`Copy ${row.name}`), {
            label: 'Copy',
          }),
          { type: 'separator' },
          singleRowAction('delete', (row: Employee) => setChosen(`Delete ${row.name}`), {
            label: 'Delete',
            danger: true,
          }),
        ],
      },
    ],
  });

  return (
    <>
      <DataTable controller={controller} pageSize={5} />
      <p>
        Chosen: <output>{chosen}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { DataTable, generalAction, localSource, singleRowAction, useDataTableController } from 'picoui/vue';

import { icons } from '../../icons.js';
import type { Employee } from './data.js';
import { employees } from './data.js';

const chosen = ref('nothing yet');

const choose = (what: string) => {
  chosen.value = what;
};

const controller = useDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
  actions: [
    generalAction('export', () => choose('Export'), {
      label: 'Export',
      variant: 'subtle',
    }),
    singleRowAction('edit', (row: Employee) => choose(`Edit ${row.name}`), {
      icon: icons.edit,
      tip: 'Edit',
      default: true,
    }),
    {
      type: 'menu',
      key: 'more',
      icon: icons.dots,
      tip: 'More',
      chevron: false,
      actions: [
        singleRowAction('copy', (row: Employee) => choose(`Copy ${row.name}`), {
          label: 'Copy',
        }),
        { type: 'separator' },
        singleRowAction('delete', (row: Employee) => choose(`Delete ${row.name}`), {
          label: 'Delete',
          danger: true,
        }),
      ],
    },
  ],
});
</script>

<template>
  <DataTable :controller="controller" :page-size="5" />
  <p>Chosen: <output>{{ chosen }}</output></p>
</template>
```

## Selection

A table with a `multiRowAction()` has a checkbox per row. The action is for the selected ones; afterwards the app loads
the table again. While rows are selected the toolbar has only the actions on them, no general one. The app can show the selection itself: the controller tells each change. A separator between two
actions is a short line between their buttons.

```html example
<ui-data-table page-size="5"></ui-data-table>
<ui-text size="small">0 selected</ui-text>
```

```ts example
import type { TableController } from 'picoui';
import { createDataTableController, localSource, multiRowAction } from 'picoui';
import 'picoui/data-table';
import 'picoui/text';

import type { Employee } from './data.js';
import { employees } from './data.js';

let rows = employees;

const sourceOf = (list: readonly Employee[]) =>
  localSource(list, {
    search: [],
  });

const controller: TableController<Employee> = createDataTableController({
  source: sourceOf(rows),
  columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
  actions: [
    multiRowAction('deselect', () => controller.clearRowSelection(), {
      label: 'Deselect',
    }),
    { type: 'separator' },
    multiRowAction(
      'delete',
      (selected: readonly Employee[]) => {
        rows = rows.filter((row) => !selected.includes(row));
        controller.update({ source: sourceOf(rows) });
        controller.reload();
      },
      { label: 'Delete', danger: true },
    ),
  ],
});

const text = document.querySelector('ui-text')!;

controller.onSelectionChange((selected) => {
  text.textContent = `${selected.length} selected`;
});

document.querySelector('ui-data-table')!.controller = controller;
```

```tsx example
import { useRef } from 'react';

import type { RowQuery, TableController } from 'picoui/react';
import {
  DataTable,
  localPage,
  multiRowAction,
  Text,
  useDataTableController,
  useDataTableSelection,
} from 'picoui/react';

import type { Employee } from './data.js';
import { employees } from './data.js';

function Example() {
  const rows = useRef<readonly Employee[]>(employees);

  const controller: TableController<Employee> = useDataTableController({
    source: async (query: RowQuery) =>
      localPage(rows.current, query, {
        search: [],
      }),
    columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
    actions: [
      multiRowAction('deselect', () => controller.clearRowSelection(), {
        label: 'Deselect',
      }),
      { type: 'separator' },
      multiRowAction(
        'delete',
        (selected: readonly Employee[]) => {
          rows.current = rows.current.filter((row) => !selected.includes(row));
          controller.reload();
        },
        { label: 'Delete', danger: true },
      ),
    ],
  });

  const selected = useDataTableSelection(controller);

  return (
    <>
      <DataTable controller={controller} pageSize={5} />
      <Text size="small">{selected.length} selected</Text>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import type { RowQuery, TableController } from 'picoui/vue';
import {
  DataTable,
  localPage,
  multiRowAction,
  Text,
  useDataTableController,
  useDataTableSelection,
} from 'picoui/vue';

import type { Employee } from './data.js';
import { employees } from './data.js';

let rows = employees;

const controller: TableController<Employee> = useDataTableController<Employee>({
  source: async (query: RowQuery) => localPage(rows, query, { search: [] }),
  columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
  actions: [
    multiRowAction('deselect', () => controller.clearRowSelection(), {
      label: 'Deselect',
    }),
    { type: 'separator' },
    multiRowAction(
      'delete',
      (selected: readonly Employee[]) => {
        rows = rows.filter((row) => !selected.includes(row));
        controller.reload();
      },
      { label: 'Delete', danger: true },
    ),
  ],
});

const selected = useDataTableSelection(controller);
</script>

<template>
  <DataTable :controller="controller" :page-size="5" />
  <Text size="small">{{ selected.length }} selected</Text>
</template>
```

## Details

`renderDetail` gives a row more to show, which the user unfolds below it. A row without details has no chevron.

```html example
<ui-data-table page-size="5"></ui-data-table>
```

```ts example
import { createDataTableController, localSource } from 'picoui';
import 'picoui/data-table';

import { employees } from './data.js';

document.querySelector('ui-data-table')!.controller = createDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
  renderDetail: ({ notes }) => notes,
});
```

```tsx example
import { DataTable, localSource, useDataTableController } from 'picoui/react';

import { employees } from './data.js';

const source = localSource(employees, { search: [] });

function Example() {
  const controller = useDataTableController({
    source,
    columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
    renderDetail: ({ notes }) => notes && <em>{notes}</em>,
  });

  return <DataTable controller={controller} pageSize={5} />;
}
```

```vue example
<script setup lang="ts">
import { h } from 'vue';

import { DataTable, localSource, useDataTableController } from 'picoui/vue';

import { employees } from './data.js';

const controller = useDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
  renderDetail: ({ notes }) => notes && h('em', notes),
});
</script>

<template>
  <DataTable :controller="controller" :page-size="5" />
</template>
```

## Editing

A column with an `edit` is a field of the edit form, and `editFields` are fields that are no columns. `editRow()` opens
the form for a row, `addRow()` for a new one; `saveRow` and `createRow` save it. A field with `required` is checked first, and
says so itself; a thrown error shows in the form.

```html example
<ui-data-table page-size="5"></ui-data-table>
```

```ts example
import type { RowQuery, TableController } from 'picoui';
import {
  createDataTableController,
  dateColumnEditor,
  generalAction,
  localPage,
  selectColumnEditor,
  singleRowAction,
  textColumnEditor,
} from 'picoui';
import 'picoui/data-table';

import { icons } from '../../icons.js';
import type { Employee } from './data.js';
import { departments, employees, newEmployee } from './data.js';

let rows = employees;

const controller: TableController<Employee> = createDataTableController({
  source: async (query: RowQuery) => localPage(rows, query, { search: [] }),
  columns: [
    { key: 'name', edit: textColumnEditor({ required: true }) },
    {
      key: 'department',
      edit: selectColumnEditor({ options: departments }),
    },
    { key: 'started', edit: dateColumnEditor() },
  ],
  editFields: [{
    key: 'email',
    label: 'Email',
    edit: textColumnEditor(),
  }],
  saveRow: async (row, draft) => {
    rows = rows.map((each) => (each.id === row.id ? draft : each));

    return draft;
  },
  createRow: async (draft) => {
    rows = [draft, ...rows];

    return draft;
  },
  actions: [
    generalAction('new', () => controller.addRow(newEmployee()), {
      label: 'New employee',
      variant: 'primary',
    }),
    singleRowAction('edit', (row: Employee) => controller.editRow(row), {
      icon: icons.edit,
      tip: 'Edit',
      default: true,
    }),
  ],
});

document.querySelector('ui-data-table')!.controller = controller;
```

```tsx example
import { useRef } from 'react';

import type { RowQuery, TableController } from 'picoui/react';
import {
  DataTable,
  dateColumnEditor,
  generalAction,
  localPage,
  selectColumnEditor,
  singleRowAction,
  textColumnEditor,
  useDataTableController,
} from 'picoui/react';

import { icons } from '../../icons.js';
import type { Employee } from './data.js';
import { departments, employees, newEmployee } from './data.js';

function Example() {
  const rows = useRef<readonly Employee[]>(employees);

  const controller: TableController<Employee> = useDataTableController({
    source: async (query: RowQuery) =>
      localPage(rows.current, query, {
        search: [],
      }),
    columns: [
      { key: 'name', edit: textColumnEditor({ required: true }) },
      {
        key: 'department',
        edit: selectColumnEditor({ options: departments }),
      },
      { key: 'started', edit: dateColumnEditor() },
    ],
    editFields: [{
      key: 'email',
      label: 'Email',
      edit: textColumnEditor(),
    }],
    saveRow: async (row, draft) => {
      rows.current = rows.current.map((each) => (each.id === row.id ? draft : each));

      return draft;
    },
    createRow: async (draft) => {
      rows.current = [draft, ...rows.current];

      return draft;
    },
    actions: [
      generalAction('new', () => controller.addRow(newEmployee()), {
        label: 'New employee',
        variant: 'primary',
      }),
      singleRowAction('edit', (row: Employee) => controller.editRow(row), {
        icon: icons.edit,
        tip: 'Edit',
        default: true,
      }),
    ],
  });

  return <DataTable controller={controller} pageSize={5} />;
}
```

```vue example
<script setup lang="ts">
import type { RowQuery, TableController } from 'picoui/vue';
import {
  DataTable,
  dateColumnEditor,
  generalAction,
  localPage,
  selectColumnEditor,
  singleRowAction,
  textColumnEditor,
  useDataTableController,
} from 'picoui/vue';

import { icons } from '../../icons.js';
import type { Employee } from './data.js';
import { departments, employees, newEmployee } from './data.js';

let rows = employees;

const controller: TableController<Employee> = useDataTableController<Employee>({
  source: async (query: RowQuery) => localPage(rows, query, { search: [] }),
  columns: [
    { key: 'name', edit: textColumnEditor({ required: true }) },
    {
      key: 'department',
      edit: selectColumnEditor({ options: departments }),
    },
    { key: 'started', edit: dateColumnEditor() },
  ],
  editFields: [{
    key: 'email',
    label: 'Email',
    edit: textColumnEditor(),
  }],
  saveRow: async (row, draft) => {
    rows = rows.map((each) => (each.id === row.id ? draft : each));

    return draft;
  },
  createRow: async (draft) => {
    rows = [draft, ...rows];

    return draft;
  },
  actions: [
    generalAction('new', () => controller.addRow(newEmployee()), {
      label: 'New employee',
      variant: 'primary',
    }),
    singleRowAction('edit', (row: Employee) => controller.editRow(row), {
      icon: icons.edit,
      tip: 'Edit',
      default: true,
    }),
  ],
});
</script>

<template>
  <DataTable :controller="controller" :page-size="5" />
</template>
```

## Columns of the user

A `hideable` column can be hidden in the column menu, a `hidden` one is at the start. A header over several columns is
an entry with `columns` of its own. The user changes a column's width at the edge of its header.

```html example
<ui-data-table page-size="5"></ui-data-table>
```

```ts example
import { createDataTableController, localSource } from 'picoui';
import 'picoui/data-table';

import { employees } from './data.js';

document.querySelector('ui-data-table')!.controller = createDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [
    { key: 'name', width: 2 },
    { key: 'city', hideable: true },
    {
      header: 'Contract',
      columns: [
        { key: 'started', hideable: true },
        { key: 'salary', hideable: true },
      ],
    },
    {
      key: 'manager',
      hideable: true,
      hidden: true,
    },
  ],
});
```

```tsx example
import { DataTable, localSource, useDataTableController } from 'picoui/react';

import { employees } from './data.js';

const source = localSource(employees, { search: [] });

function Example() {
  const controller = useDataTableController({
    source,
    columns: [
      { key: 'name', width: 2 },
      { key: 'city', hideable: true },
      {
        header: 'Contract',
        columns: [
          { key: 'started', hideable: true },
          { key: 'salary', hideable: true },
        ],
      },
      {
        key: 'manager',
        hideable: true,
        hidden: true,
      },
    ],
  });

  return <DataTable controller={controller} pageSize={5} />;
}
```

```vue example
<script setup lang="ts">
import { DataTable, localSource, useDataTableController } from 'picoui/vue';

import { employees } from './data.js';

const controller = useDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [
    { key: 'name', width: 2 },
    { key: 'city', hideable: true },
    {
      header: 'Contract',
      columns: [
        { key: 'started', hideable: true },
        { key: 'salary', hideable: true },
      ],
    },
    {
      key: 'manager',
      hideable: true,
      hidden: true,
    },
  ],
});
</script>

<template>
  <DataTable :controller="controller" :page-size="5" />
</template>
```

## Groups

`groupBy` puts the rows under a header per group, which collapses. The source keeps a group's rows together, in the order
of `groupOrder`. With `selectable-groups` a group has a checkbox, and a `groupAction()` is a button of its header.

```html example
<ui-data-table selectable-groups footer="never" page-size="100"></ui-data-table>
<p>Chosen: <output>nothing yet</output></p>
```

```ts example
import { createDataTableController, groupAction, localSource, multiRowAction } from 'picoui';
import 'picoui/data-table';

import { icons } from '../../icons.js';
import type { Task } from './data.js';
import { statuses, tasks } from './data.js';

const output = document.querySelector('output')!;

document.querySelector('ui-data-table')!.controller = createDataTableController({
  source: localSource(tasks, {
    search: [],
    groupBy: 'status',
    groupOrder: statuses,
  }),
  columns: [{ key: 'title', width: 2 }, { key: 'owner' }],
  groupBy: 'status',
  actions: [
    groupAction(
      'add',
      (group) => {
        output.value = `A new task in ${group.key}`;
      },
      { icon: icons.plus, tip: 'New task' },
    ),
    multiRowAction(
      'done',
      (rows: readonly Task[]) => {
        output.value = `${rows.length} done`;
      },
      { label: 'Mark as done' },
    ),
  ],
});
```

```tsx example
import { useState } from 'react';

import { DataTable, groupAction, localSource, multiRowAction, useDataTableController } from 'picoui/react';

import { icons } from '../../icons.js';
import type { Task } from './data.js';
import { statuses, tasks } from './data.js';

const source = localSource(tasks, {
  search: [],
  groupBy: 'status',
  groupOrder: statuses,
});

function Example() {
  const [chosen, setChosen] = useState('nothing yet');

  const controller = useDataTableController({
    source,
    columns: [{ key: 'title', width: 2 }, { key: 'owner' }],
    groupBy: 'status',
    actions: [
      groupAction('add', (group) => setChosen(`A new task in ${group.key}`), {
        icon: icons.plus,
        tip: 'New task',
      }),
      multiRowAction('done', (rows: readonly Task[]) => setChosen(`${rows.length} done`), {
        label: 'Mark as done',
      }),
    ],
  });

  return (
    <>
      <DataTable controller={controller} selectableGroups footer="never" pageSize={100} />
      <p>
        Chosen: <output>{chosen}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { DataTable, groupAction, localSource, multiRowAction, useDataTableController } from 'picoui/vue';

import { icons } from '../../icons.js';
import type { Task } from './data.js';
import { statuses, tasks } from './data.js';

const chosen = ref('nothing yet');

const controller = useDataTableController({
  source: localSource(tasks, {
    search: [],
    groupBy: 'status',
    groupOrder: statuses,
  }),
  columns: [{ key: 'title', width: 2 }, { key: 'owner' }],
  groupBy: 'status',
  actions: [
    groupAction('add', (group) => void (chosen.value = `A new task in ${group.key}`), {
      icon: icons.plus,
      tip: 'New task',
    }),
    multiRowAction('done', (rows: readonly Task[]) => void (chosen.value = `${rows.length} done`), {
      label: 'Mark as done',
    }),
  ],
});
</script>

<template>
  <DataTable :controller="controller" selectable-groups footer="never" :page-size="100" />
  <p>Chosen: <output>{{ chosen }}</output></p>
</template>
```

## Moving rows

With `reorder`, the user moves a row by its handle, or with Alt and the arrow keys. The app gets the row and its new
neighbors, and saves the order.

```html example
<ui-data-table footer="never" page-size="100"></ui-data-table>
<p>Moved: <output>nothing yet</output></p>
```

```ts example
import { createDataTableController, localSource } from 'picoui';
import 'picoui/data-table';

import type { Task } from './data.js';
import { tasks } from './data.js';

const output = document.querySelector('output')!;

document.querySelector('ui-data-table')!.controller = createDataTableController<Task>({
  source: localSource(tasks, { search: [] }),
  columns: [{ key: 'title', width: 2 }, { key: 'owner' }],
  reorder: ({ row, after }) => {
    output.value = after ? `${row.title}, after: ${after.title}` : `${row.title}, to the start`;
  },
});
```

```tsx example
import { useState } from 'react';

import { DataTable, localSource, useDataTableController } from 'picoui/react';

import type { Task } from './data.js';
import { tasks } from './data.js';

const source = localSource(tasks, { search: [] });

function Example() {
  const [moved, setMoved] = useState('nothing yet');

  const controller = useDataTableController<Task>({
    source,
    columns: [{ key: 'title', width: 2 }, { key: 'owner' }],
    reorder: ({ row, after }) => setMoved(after ? `${row.title}, after: ${after.title}` : `${row.title}, to the start`),
  });

  return (
    <>
      <DataTable controller={controller} footer="never" pageSize={100} />
      <p>
        Moved: <output>{moved}</output>
      </p>
    </>
  );
}
```

```vue example
<script setup lang="ts">
import { ref } from 'vue';

import { DataTable, localSource, useDataTableController } from 'picoui/vue';

import type { Task } from './data.js';
import { tasks } from './data.js';

const moved = ref('nothing yet');

const controller = useDataTableController<Task>({
  source: localSource(tasks, { search: [] }),
  columns: [{ key: 'title', width: 2 }, { key: 'owner' }],
  reorder: ({ row, after }) => {
    moved.value = after ? `${row.title}, after: ${after.title}` : `${row.title}, to the start`;
  },
});
</script>

<template>
  <DataTable :controller="controller" footer="never" :page-size="100" />
  <p>Moved: <output>{{ moved }}</output></p>
</template>
```

## Look

The `density` is the height of the rows, `striped` tints every other one. The pager can be in the toolbar. A table with a
height of its own scrolls its rows, and its header and footer stay.

```html example
<ui-data-table
  density="compact"
  striped
  show-total
  pager-position="toolbar"
  page-size="25"
  style="height: 20rem"
></ui-data-table>
```

```ts example
import { createDataTableController, localSource } from 'picoui';
import 'picoui/data-table';

import { employees } from './data.js';

document.querySelector('ui-data-table')!.controller = createDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
});
```

```tsx example
import { DataTable, localSource, useDataTableController } from 'picoui/react';

import { employees } from './data.js';

const source = localSource(employees, { search: [] });

function Example() {
  const controller = useDataTableController({
    source,
    columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
  });

  return (
    <DataTable
      controller={controller}
      density="compact"
      striped
      showTotal
      pagerPosition="toolbar"
      pageSize={25}
      style={{ height: '20rem' }}
    />
  );
}
```

```vue example
<script setup lang="ts">
import { DataTable, localSource, useDataTableController } from 'picoui/vue';

import { employees } from './data.js';

const controller = useDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
});
</script>

<template>
  <DataTable
    :controller="controller"
    density="compact"
    striped
    show-total
    pager-position="toolbar"
    :page-size="25"
    style="height: 20rem"
  />
</template>
```

## Cards

In a narrow place, the rows are cards. The `layout` decides it: by the width (`auto`), always a table, or always cards.

```html example
<ui-data-table layout="cards" page-size="3"></ui-data-table>
```

```ts example
import { createDataTableController, localSource } from 'picoui';
import 'picoui/data-table';

import { employees } from './data.js';

document.querySelector('ui-data-table')!.controller = createDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
});
```

```tsx example
import { DataTable, localSource, useDataTableController } from 'picoui/react';

import { employees } from './data.js';

const source = localSource(employees, { search: [] });

function Example() {
  const controller = useDataTableController({
    source,
    columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
  });

  return <DataTable controller={controller} layout="cards" pageSize={3} />;
}
```

```vue example
<script setup lang="ts">
import { DataTable, localSource, useDataTableController } from 'picoui/vue';

import { employees } from './data.js';

const controller = useDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
});
</script>

<template>
  <DataTable :controller="controller" layout="cards" :page-size="3" />
</template>
```

## Cards as a list

A column that names its place in a card (`card`) makes the cards the entries of a list, as on a phone: a title, a text
of at most two lines and one line of details, without the columns' labels. The row's actions are behind one menu.

```html example
<ui-data-table layout="cards" page-size="3"></ui-data-table>
```

```ts example
import { createDataTableController, localSource, singleRowAction } from 'picoui';
import 'picoui/data-table';

import type { Employee } from './data.js';
import { employees } from './data.js';

document.querySelector('ui-data-table')!.controller = createDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [
    {
      key: 'name',
      card: 'title',
    },
    {
      key: 'notes',
      card: 'text',
    },
    {
      key: 'department',
      card: 'detail',
    },
    {
      key: 'city',
      card: 'detail',
    },
  ],
  actions: [
    singleRowAction<Employee>('edit', () => {}, { label: 'Edit' }),
    singleRowAction<Employee>('remove', () => {}, { label: 'Remove', danger: true }),
  ],
});
```

```tsx example
import { DataTable, localSource, singleRowAction, useDataTableController } from 'picoui/react';

import type { Employee } from './data.js';
import { employees } from './data.js';

const source = localSource(employees, { search: [] });

function Example() {
  const controller = useDataTableController({
    source,
    columns: [
      {
        key: 'name',
        card: 'title',
      },
      {
        key: 'notes',
        card: 'text',
      },
      {
        key: 'department',
        card: 'detail',
      },
      {
        key: 'city',
        card: 'detail',
      },
    ],
    actions: [
      singleRowAction<Employee>('edit', () => {}, { label: 'Edit' }),
      singleRowAction<Employee>('remove', () => {}, { label: 'Remove', danger: true }),
    ],
  });

  return <DataTable controller={controller} layout="cards" pageSize={3} />;
}
```

```vue example
<script setup lang="ts">
import { DataTable, localSource, singleRowAction, useDataTableController } from 'picoui/vue';

import type { Employee } from './data.js';
import { employees } from './data.js';

const controller = useDataTableController({
  source: localSource(employees, { search: [] }),
  columns: [
    {
      key: 'name',
      card: 'title',
    },
    {
      key: 'notes',
      card: 'text',
    },
    {
      key: 'department',
      card: 'detail',
    },
    {
      key: 'city',
      card: 'detail',
    },
  ],
  actions: [
    singleRowAction<Employee>('edit', () => {}, { label: 'Edit' }),
    singleRowAction<Employee>('remove', () => {}, { label: 'Remove', danger: true }),
  ],
});
</script>

<template>
  <DataTable :controller="controller" layout="cards" :page-size="3" />
</template>
```

## In another language

The texts of the toolbar, the pager and the filters, the numbers and the dates to choose are in the language of the app
root; the headers and the cells are the app's. `germanI18n` is the app's `I18nAdapter`, here with the messages of
`picoui/locales/de.json`.

```html example
<ui-app-root>
  <ui-data-table searchable reloadable page-size="5"></ui-data-table>
</ui-app-root>
```

```ts example
import { createDataTableController, dateRangeFilter, localSource, textFilter } from 'picoui';
import 'picoui/app-root';
import 'picoui/data-table';

import { germanI18n } from '../../i18n.js';
import { employees } from './data.js';

document.querySelector('ui-app-root')!.i18n = germanI18n;

document.querySelector('ui-data-table')!.controller = createDataTableController({
  title: 'Mitarbeitende',
  source: localSource(employees, { search: ['name', 'city'] }),
  columns: [
    {
      key: 'name',
      header: 'Name',
      sortable: true,
    },
    {
      key: 'city',
      header: 'Stadt',
      sortable: true,
    },
    { key: 'started', header: 'Eintritt' },
  ],
  filters: {
    name: textFilter({ matchModes: true }),
    started: dateRangeFilter(),
  },
});
```

```tsx example
import { AppRoot, DataTable, dateRangeFilter, localSource, textFilter, useDataTableController } from 'picoui/react';

import { germanI18n } from '../../i18n.js';
import { employees } from './data.js';

const source = localSource(employees, { search: ['name', 'city'] });

function Example() {
  const controller = useDataTableController({
    title: 'Mitarbeitende',
    source,
    columns: [
      {
        key: 'name',
        header: 'Name',
        sortable: true,
      },
      {
        key: 'city',
        header: 'Stadt',
        sortable: true,
      },
      { key: 'started', header: 'Eintritt' },
    ],
    filters: {
      name: textFilter({ matchModes: true }),
      started: dateRangeFilter(),
    },
  });

  return (
    <AppRoot i18n={germanI18n}>
      <DataTable controller={controller} searchable reloadable pageSize={5} />
    </AppRoot>
  );
}
```

```vue example
<script setup lang="ts">
import {
  AppRoot,
  DataTable,
  dateRangeFilter,
  localSource,
  textFilter,
  useDataTableController,
} from 'picoui/vue';

import { germanI18n } from '../../i18n.js';
import { employees } from './data.js';

const controller = useDataTableController({
  title: 'Mitarbeitende',
  source: localSource(employees, { search: ['name', 'city'] }),
  columns: [
    {
      key: 'name',
      header: 'Name',
      sortable: true,
    },
    {
      key: 'city',
      header: 'Stadt',
      sortable: true,
    },
    { key: 'started', header: 'Eintritt' },
  ],
  filters: {
    name: textFilter({ matchModes: true }),
    started: dateRangeFilter(),
  },
});
</script>

<template>
  <AppRoot :i18n="germanI18n">
    <DataTable :controller="controller" searchable reloadable :page-size="5" />
  </AppRoot>
</template>
```
