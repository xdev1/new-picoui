# Data table

Rows from a source, a page at a time: with search, sorting, filters, actions, editing and groups, each only when it is
asked for. What the table is about is in its controller, how it looks in its attributes.

## Live demo

```html live
<ui-data-table page-size="50" density="compact" searchable show-total selection-appearance="accent" style="max-height: 24rem"></ui-data-table>
<p>Chosen: <output>nothing yet</output></p>
```

```ts live
import 'picoui/data-table';

import { employeesController } from './playground/controller.js';

const table = document.querySelector('ui-data-table')!;
const output = document.querySelector('output')!;

table.controller = employeesController(table, (text) => {
  output.value = text;
});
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
- **Editing**: a row's form, also a new row's, over the table, below its title. See [Editing](#data-table/editing).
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

[Try its look in the playground →](#data-table/playground): a control per attribute of the element, on this table.
