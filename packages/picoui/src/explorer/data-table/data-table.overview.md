# Data table

Rows from a source, a page at a time: with search, sorting, filters, actions, editing and groups, each only when it is
asked for. What the table is about is in its controller, how it looks in its attributes.

## Live demo

```html live
<ui-data-table searchable reloadable show-total striped page-size="5"></ui-data-table>
<p>Chosen: <output>nothing yet</output></p>
```

```ts live
import type { RowQuery, SavedFilter, TableController } from 'picoui';
import {
  booleanFilter,
  createDataTableController,
  dateColumnEditor,
  dateRangeFilter,
  generalAction,
  localPage,
  multiRowAction,
  numberRangeFilter,
  selectColumnEditor,
  selectFilter,
  singleRowAction,
  textColumnEditor,
  textFilter,
} from 'picoui';
import 'picoui/data-table';

import { icons } from '../icons.js';
import type { Employee } from './data.js';
import { departments, employees, newEmployee } from './data.js';

const table = document.querySelector('ui-data-table')!;
const output = document.querySelector('output')!;

let rows = employees;

const choose = (text: string) => {
  output.value = text;
};

function check({ name }: Employee) {
  if (name.trim() === '') {
    throw new Error('The name must not be empty.');
  }
}

function removeRows(removed: readonly Employee[]) {
  rows = rows.filter((row) => !removed.includes(row));
  controller.reload();
  choose(removed.length === 1 ? `Deleted ${removed[0]!.name}` : `Deleted ${removed.length} employees`);
}

// The filters the user saved: the app's data.
function showSaved(items: readonly SavedFilter[]) {
  table.savedFilters = {
    items,
    save: async (name, filters) => showSaved([...items, { id: crypto.randomUUID(), name, filters }]),
    remove: (id) => showSaved(items.filter((item) => item.id !== id)),
  };
}

showSaved([{ id: 'builders', name: 'Who builds it', filters: { department: ['Engineering', 'Design'] } }]);

const controller: TableController<Employee> = createDataTableController({
  title: 'Employees',
  subtitle: 'Search, sort, filter, select, open, edit.',
  // Like a server: a page takes a second.
  source: async (query: RowQuery) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));

    return localPage(rows, query, { search: ['name', 'city', 'email'] });
  },
  defaultSort: { key: 'name', direction: 'asc' },
  columns: [
    { key: 'name', width: 2, sortable: true, edit: textColumnEditor() },
    { key: 'department', sortable: true, edit: selectColumnEditor({ options: departments }) },
    { key: 'city', sortable: true, hideable: true, edit: textColumnEditor() },
    { key: 'started', sortable: true, hideable: true, edit: dateColumnEditor() },
    { key: 'salary', sortable: true, hideable: true },
    { key: 'manager', hideable: true, hidden: true },
  ],
  filters: {
    name: textFilter(),
    department: selectFilter({ options: departments, multiple: true }),
    started: dateRangeFilter(),
    salary: numberRangeFilter(),
    active: { label: 'Active', filter: booleanFilter() },
  },
  renderDetail: ({ email, manager, notes }) => `${email}, reports to ${manager}. ${notes}`,
  editFields: [{ key: 'email', label: 'Email', edit: textColumnEditor() }],
  saveRow: async (row, draft) => {
    check(draft);
    rows = rows.map((each) => (each.id === row.id ? draft : each));

    return draft;
  },
  createRow: async (draft) => {
    check(draft);
    rows = [draft, ...rows];

    return draft;
  },
  actions: [
    generalAction('new', () => controller.addRow(newEmployee()), {
      label: 'New employee',
      icon: icons.plus,
      variant: 'primary',
    }),
    // A menu of actions for the table.
    {
      type: 'menu',
      key: 'export',
      label: 'Export',
      actions: [
        generalAction('csv', () => choose('Export as CSV'), { label: 'As CSV' }),
        generalAction('excel', () => choose('Export as Excel'), { label: 'As Excel' }),
        { type: 'separator' },
        generalAction('print', () => choose('Print'), { label: 'Print…' }),
      ],
    },
    // A menu of actions for the selected rows.
    {
      type: 'menu',
      key: 'selected',
      label: 'Selected',
      actions: [
        multiRowAction('mail', (selected: readonly Employee[]) => choose(`Mail to ${selected.length}`), {
          label: 'Send a mail',
        }),
        multiRowAction('move', (selected: readonly Employee[]) => choose(`Move ${selected.length}`), {
          label: 'Move to another department…',
        }),
        { type: 'separator' },
        multiRowAction('delete-selected', removeRows, { label: 'Delete', variant: 'danger' }),
      ],
    },
    // A row's actions: one in its column and by a double click, the others in its menu and its context menu.
    singleRowAction('edit', (row: Employee) => controller.editRow(row), {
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
        singleRowAction('copy', (row: Employee) => choose(`Copy ${row.name}`), { label: 'Copy', contextMenu: true }),
        singleRowAction('mail-one', (row: Employee) => choose(`Mail to ${row.name}`), {
          label: 'Send a mail',
          contextMenu: true,
        }),
        { type: 'separator' },
        singleRowAction('delete', (row: Employee) => removeRows([row]), {
          label: 'Delete',
          variant: 'danger',
          contextMenu: true,
        }),
      ],
    },
  ],
});

table.controller = controller;
```

## When to use

- A list of records the user searches, filters and acts on: users, orders, documents.
- Data from a server, loaded page by page, sorted and filtered there.
- A list that needs more over time: a filter today, editing in place tomorrow, without another component.

When not:

- A few rows of plain values without any of this: a `<table>`.
- Data that is a tree: the [tree view](#tree-view).
- A grid to type into like a spreadsheet: the table edits one row at a time, in a form.

## Features

- **A source and columns**: a function that gives a page of rows, and what each column shows. See
  [Source and columns](#data-table/source-and-columns), [Cells](#data-table/cells) and [Server](#data-table/server).
- **Search, sorting and filters**: a search field, a click on a header, a drawer of filters, and filters the user
  saved. See [Search and sorting](#data-table/search-and-sorting), [Filters](#data-table/filters) and
  [Saved filters](#data-table/saved-filters).
- **Actions and selection**: for the table, a row, several rows or a group; the selection follows from them. See
  [Actions](#data-table/actions) and [Selection](#data-table/selection).
- **Details** below a row. See [Details](#data-table/details).
- **Editing**: a row's form below it, a new row above the rows. See [Editing](#data-table/editing).
- **Columns of the user**: shown, hidden and ordered by them. See
  [Columns of the user](#data-table/columns-of-the-user).
- **Groups** and **moving rows**. See [Groups](#data-table/groups) and [Moving rows](#data-table/moving-rows).
- **Look**: stripes, the pager's place, the footer; cards in a narrow table. See [Look](#data-table/look) and
  [Cards](#data-table/cards).

## Good to know

- Every part is off until it is asked for: a table with a source and columns is only that.
- Another page, sort, search or filter clears the selection: it is always of rows in sight.
- The filters count on "Apply", not while they are changed.
- Its buttons, menus and fields are this package's: one look with the forms around it.
