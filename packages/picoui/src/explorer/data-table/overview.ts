import type {
  CheckboxGroupElement,
  DataTableElement,
  RowQuery,
  SavedFilter,
  SelectFieldElement,
  TableController,
} from '../../main/index.js';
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
} from '../../main/index.js';
// The elements of the table and of the controls (`<ui-data-table>`, `<ui-select-field>`, …).
import '../../main/ui/index.js';

import { icons } from '../icons.js';
import type { Employee } from './data.js';
import { departments, employees, newEmployee } from './data.js';
import type { Flag } from './overview/data.js';
import { flags, flagsOn, settings } from './overview/data.js';
import './overview/overview.css';

export { DataTableOverview as PageOverview };

const markup = /* html */ `
  <div class="data-table-overview">
    <div class="data-table-overview__controls" data-part="controls">
      <ui-checkbox-group
        class="data-table-overview__flags"
        label="Options"
        orientation="horizontal"
        data-part="flags"
      ></ui-checkbox-group>
    </div>
    <ui-data-table class="data-table-overview__table" page-size="5" data-part="table"></ui-data-table>
    <p class="data-table-overview__chosen">Chosen: <output data-part="chosen">nothing yet</output></p>
  </div>
`;

// The overview of the page "Data table", a playground: a table with search, filters, details, editing and actions,
// and above it a control per attribute of the element, so only of its look (this package's fields). What the table is
// about (its controller) stays the same: a control sets an attribute, so the page, the sort, the selection and the
// filters stay.
// A light DOM element, exported and not registered: the explorer registers it.
class DataTableOverview extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (!this.#rendered) {
      this.#rendered = true;
      this.#render();
    }
  }

  #render(): void {
    this.innerHTML = markup;

    const table = partOf<DataTableElement>(this, 'table');
    const flagsGroup = partOf<CheckboxGroupElement>(this, 'flags');

    // A select per setting, before the options: its attribute is the control's label.
    for (const setting of settings) {
      const field = document.createElement('ui-select-field') as SelectFieldElement;

      field.className = 'data-table-overview__select';
      field.label = setting.attribute;
      // No clear button: a setting always has a value.
      field.required = true;
      field.options = setting.values.map((value) => ({ value, label: value }));
      field.value = setting.start;
      field.addEventListener('change', () => table.setAttribute(setting.attribute, field.value));
      table.setAttribute(setting.attribute, setting.start);
      flagsGroup.before(field);
    }

    const applyFlags = () => {
      const isOn = (flag: Flag) => flagsGroup.values.includes(flag);

      table.striped = isOn('striped');
      table.searchable = isOn('searchable');
      table.reloadable = isOn('reloadable');
      table.showTotal = isOn('show-total');
      // Not an attribute: the app's height, in which only the rows scroll.
      table.toggleAttribute('data-limited', isOn('limited-height'));
    };

    flagsGroup.options = flags;
    flagsGroup.values = flagsOn;
    flagsGroup.addEventListener('change', applyFlags);
    applyFlags();

    table.controller = employeesController(table, partOf<HTMLOutputElement>(this, 'chosen'));
  }
}

// The table's controller: the employees, with what an app gives a table like this one.
function employeesController(table: DataTableElement, output: HTMLOutputElement): TableController<Employee> {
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

function partOf<E extends HTMLElement>(root: ParentNode, name: string): E {
  const part = root.querySelector<E>(`[data-part="${name}"]`);

  if (part === null) {
    throw new Error(`The overview has no part "${name}"`);
  }

  return part;
}
