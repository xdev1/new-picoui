import type { DataTableElement, RowQuery, SavedFilter, TableController } from '../../../main/index.js';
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
} from '../../../main/index.js';
import { icons } from '../../icons.js';
import type { Employee } from '../data.js';
import { departments, employees, newEmployee } from '../data.js';

export { employeesController };

// The table of the page's overview, its live demo and its playground: the employees, with search, filters, details,
// editing and actions.

// The table's controller: the employees, with what an app gives a table like this one. `choose` shows what an action
// did.
function employeesController(table: DataTableElement, choose: (text: string) => void): TableController<Employee> {
  let rows = employees;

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
      // An action for the selected rows, and a menu of them.
      multiRowAction('delete-selected', removeRows, { label: 'Delete selected', icon: icons.trash, variant: 'danger' }),
      {
        type: 'menu',
        key: 'export',
        label: 'Export',
        actions: [
          multiRowAction('csv', (selected: readonly Employee[]) => choose(`Export ${selected.length} as CSV`), {
            label: 'CSV',
            icon: icons.fileText,
          }),
          multiRowAction(
            'calc',
            (selected: readonly Employee[]) => choose(`Export ${selected.length} for Libre Calc`),
            {
              label: 'Libre Calc',
              icon: icons.table,
            },
          ),
          multiRowAction('excel', (selected: readonly Employee[]) => choose(`Export ${selected.length} for Excel`), {
            label: 'Excel',
            icon: icons.fileSpreadsheet,
          }),
        ],
      },
      // A row's actions: two in its column (one also by a double click), the others in its menu and its context menu.
      singleRowAction('edit', (row: Employee) => controller.editRow(row), {
        icon: icons.edit,
        tip: 'Edit',
        default: true,
      }),
      singleRowAction('delete', (row: Employee) => removeRows([row]), {
        icon: icons.trash,
        tip: 'Delete',
        variant: 'danger',
        contextMenu: true,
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
        ],
      },
    ],
  });

  return controller;
}
