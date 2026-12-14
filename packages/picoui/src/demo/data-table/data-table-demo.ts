import type { DataTableElement, RowQuery, SavedFilter, TableController } from '../../main/index.js';
import {
  autocompleteFilter,
  booleanFilter,
  createDataTableController,
  dateColumnEditor,
  dateRangeFilter,
  generalAction,
  groupAction,
  localPage,
  localSource,
  multiRowAction,
  numberRangeFilter,
  SelectFieldElement,
  SwitchElement,
  selectColumnEditor,
  selectFilter,
  singleRowAction,
  textColumnEditor,
  textFilter,
} from '../../main/index.js';
import '../../main/ui/data-table.js';
import '../../main/ui/select-field.js';
import '../../main/ui/switch.js';
import { demoI18nAdapter } from '../i18n.js';
import {
  DOTS_ICON,
  DOWNLOAD_ICON,
  EDIT_ICON,
  formatDate,
  formatMoney,
  initialsOf,
  loadManagers,
  MAIL_ICON,
  newEmployee,
  PLUS_ICON,
  SAVED_FILTERS,
  SUBTITLE,
  TASK_PAGE,
  TRASH_ICON,
} from './content.js';
import type { Employee, Task } from './data.js';
import { DEPARTMENTS, EMPLOYEES, TASKS, wait } from './data.js';
import './data-table-demo.css';

export { DataTableDemo };

// The settings of the first table: each an attribute of the element.
const SETTINGS = [
  { name: 'density', values: ['normal', 'compact', 'comfortable'] },
  { name: 'layout', values: ['', 'auto', 'table', 'cards'] },
  { name: 'footer', values: ['auto', 'always', 'never'] },
  { name: 'pager-position', values: ['footer', 'toolbar'] },
  { name: 'selection-appearance', values: ['neutral', 'accent'] },
  { name: 'row-action-look', values: ['icon', 'label', 'iconAndLabel'] },
] as const;

const SWITCHES = ['striped', 'searchable', 'reloadable', 'show-total'] as const;

const HTML = `
  <ui-app-root>
    <section class="ui-stack" data-view="employees" data-label="Employees">
      <p class="ui-note">
        <code>&lt;ui-data-table&gt;</code> with a <code>controller</code> (<code>createDataTableController()</code>): a
        made-up server (a delay; search, sorting, filters and paging in the source), row details, a column group, hideable
        and resizable columns, actions (the toolbar, the rows, a selection, the context menu; a double click edits), the
        filter drawer with saved filters, and editing a row in a form (<code>saveRow</code>, <code>createRow</code>).
        The settings are the element's attributes.
      </p>
      <form class="data-table-demo__settings" data-settings>
        ${
  SETTINGS.map(({ name, values }) => `
        <ui-select-field class="ui-demo__setting" name="${name}" label="${name}" value="${values[0]}"
          placeholder="(not set)"${values[0] === '' ? '' : ' required'}>
          ${values.filter((value) => value !== '').map((value) => `<ui-option>${value}</ui-option>`).join('')}
        </ui-select-field>`).join('')
}
        ${SWITCHES.map((name) => `<ui-switch name="${name}" label="${name}" checked></ui-switch>`).join('')}
      </form>
      <ui-data-table class="data-table-demo__table" data-employees striped searchable reloadable show-total></ui-data-table>
      <output class="ui-result data-table-demo__log" data-log></output>
    </section>
    <section class="ui-stack" data-view="tasks" data-label="Tasks">
      <p class="ui-note">
        Rows in groups (<code>groupBy</code>, collapsible; <code>selectable-groups</code>: a checkbox per group), moved by
        their handle or with Alt+ArrowUp and Alt+ArrowDown, also into another group (<code>reorder</code>); a group action
        adds a task to its group (the changed list as a new source: the controller's <code>update()</code>). A fixed list (<code>localSource()</code> with <code>groupBy</code> and
        <code>groupOrder</code>: it keeps the groups together, in the statuses' order, the empty one too), all on one page.
      </p>
      <ui-data-table class="data-table-demo__table--auto" data-tasks selectable-groups footer="never" page-size="100"></ui-data-table>
    </section>
    <section class="ui-stack" data-view="plain" data-label="Plain">
      <p class="ui-note">
        The least a table needs: a source and columns. No toolbar, no selection; the headers come from the keys.
      </p>
      <ui-data-table class="data-table-demo__table--auto" data-plain page-size="5"></ui-data-table>
    </section>
  </ui-app-root>
`;

// The demo of the data table, as a light DOM custom element without attributes, so a page can show it alone or
// together with the demos of other components. Exported and not registered: the page registers it under a tag name of
// its choice.
//
// Its examples are views (`data-view`, named by `data-label`): the demo's page shows one at a time, chosen in its
// navigation (`demo-page.ts`); alone on a page, all of them show.
class DataTableDemo extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (this.#rendered) {
      return;
    }

    this.#rendered = true;
    this.classList.add('data-table-demo');
    this.innerHTML = HTML;
    this.querySelector('ui-app-root')!.i18n = demoI18nAdapter;

    const log = this.querySelector<HTMLOutputElement>('[data-log]')!;

    this.#setUpEmployees(this.querySelector<DataTableElement>('[data-employees]')!, (line) => {
      log.textContent = `${line}\n${log.textContent ?? ''}`.trim();
    });
    this.#setUpTasks(this.querySelector<DataTableElement>('[data-tasks]')!);
    this.#setUpPlain(this.querySelector<DataTableElement>('[data-plain]')!);
  }

  #setUpEmployees(table: DataTableElement, log: (line: string) => void): void {
    // The made-up server's data: changed by the form and by Delete.
    let employees = [...EMPLOYEES];

    // The made-up server: every query after a delay; "fail" as the search fails.
    const load = async (query: RowQuery, signal: AbortSignal) => {
      await wait(350, signal);

      if (query.search === 'fail') {
        throw new Error('The made-up server failed.');
      }

      // The filters need no predicates: each one's key is a field of the row, matched by the shape of its value.
      return localPage(employees, query, { search: ['name', 'email', 'city'] });
    };

    const controller: TableController<Employee> = createDataTableController<Employee>({
      source: load,
      title: 'Employees',
      subtitle: SUBTITLE,
      defaultSort: { key: 'name', direction: 'asc' },
      columns: [
        { key: 'name', sortable: true, width: 2, render: personCell, edit: textColumnEditor() },
        { key: 'department', sortable: true, hideable: true, edit: selectColumnEditor({ options: DEPARTMENTS }) },
        { key: 'city', sortable: true, hideable: true, edit: textColumnEditor() },
        {
          header: 'Contract',
          columns: [
            {
              key: 'started',
              sortable: true,
              hideable: true,
              render: (employee) => formatDate(employee.started),
              edit: dateColumnEditor(),
            },
            {
              key: 'salary',
              sortable: true,
              hideable: true,
              align: 'end',
              render: (employee) => formatMoney(employee.salary),
            },
          ],
        },
        { key: 'active', header: 'Status', width: '7rem', hideable: true, render: statusCell },
        { key: 'manager', hideable: true, hidden: true },
      ],
      editFields: [{ key: 'email', label: 'Email', edit: textColumnEditor() }],
      filters: {
        name: textFilter({ matchModes: true }),
        department: selectFilter({ options: DEPARTMENTS, multiple: true }),
        manager: autocompleteFilter({ load: loadManagers, multiple: true }),
        started: dateRangeFilter(),
        salary: numberRangeFilter(),
        active: { label: 'Active', filter: booleanFilter() },
      },
      renderDetail: (employee) => (employee.notes === '' ? null : detailOf(employee)),
      actions: [
        generalAction('new', () => controller.addRow(newEmployee()), {
          label: 'New employee',
          icon: PLUS_ICON,
          variant: 'primary',
        }),
        {
          type: 'menu',
          key: 'export',
          label: 'Export',
          icon: DOWNLOAD_ICON,
          actions: [
            generalAction('csv', () => log('Export as CSV'), { label: 'As CSV' }),
            generalAction('pdf', () => log('Export as PDF'), { label: 'As PDF' }),
          ],
        },
        singleRowAction('edit', (employee: Employee) => controller.editRow(employee), {
          icon: EDIT_ICON,
          label: 'Edit',
          tip: 'Edit',
          default: true,
          show: 'both',
        }),
        {
          type: 'menu',
          key: 'more',
          icon: DOTS_ICON,
          tip: 'More',
          chevron: false,
          actions: [
            singleRowAction('mail', (employee: Employee) => log(`Mail to ${employee.email}`), {
              label: 'Send a mail',
              icon: MAIL_ICON,
            }),
            { type: 'separator' },
            singleRowAction('delete-one', (employee: Employee) => remove([employee]), {
              label: 'Delete',
              icon: TRASH_ICON,
              variant: 'danger',
            }),
          ],
        },
        multiRowAction('mail-all', (rows: readonly Employee[]) => log(`Mail to ${rows.length} people`), {
          label: 'Send a mail',
          icon: MAIL_ICON,
        }),
        multiRowAction('delete', (rows: readonly Employee[]) => remove(rows), {
          label: 'Delete',
          icon: TRASH_ICON,
          variant: 'danger',
        }),
      ],
      saveRow: async (employee, draft) => {
        await wait(400);

        if (draft.name.trim() === '') {
          throw new Error('The name must not be empty.');
        }

        employees = employees.map((each) => (each.id === employee.id ? draft : each));
        log(`Saved ${draft.name}`);

        return draft;
      },
      createRow: async (draft) => {
        await wait(400);

        if (draft.name.trim() === '') {
          throw new Error('The name must not be empty.');
        }

        const created = {
          ...draft,
          id: `e${Date.now()}`,
          email: draft.email || `${draft.name.replace(/\s+/g, '.').toLowerCase()}@example.com`,
        };

        employees = [created, ...employees];
        log(`Created ${created.name}`);

        return created;
      },
    });

    const remove = (rows: readonly Employee[]) => {
      employees = employees.filter((employee) => !rows.includes(employee));
      log(`Deleted ${rows.map((employee) => employee.name).join(', ')}`);
      controller.reload();
    };

    controller.onSelectionChange((rows) => log(`Selected: ${rows.length}`));

    // Saved filters, stored by the demo in memory.
    let saved: readonly SavedFilter[] = SAVED_FILTERS;

    const showSaved = () => {
      table.savedFilters = {
        items: saved,
        sharing: true,
        save: async (name, filters, { shared }) => {
          await wait(300);

          if (saved.some((item) => item.name === name)) {
            throw new Error(`"${name}" exists already.`);
          }

          saved = [...saved, { id: `own-${Date.now()}`, name, filters, shared }];
          showSaved();
        },
        remove: (id) => {
          saved = saved.filter((item) => item.id !== id);
          showSaved();
        },
        setShared: (id, shared) => {
          saved = saved.map((item) => (item.id === id ? { ...item, shared } : item));
          showSaved();
        },
      };
    };

    showSaved();
    table.controller = controller;

    // The settings form: each control an attribute of the table.
    const settings = this.querySelector<HTMLFormElement>('[data-settings]')!;

    settings.addEventListener('change', (event) => {
      const control = event.target;

      // A select without a value (cleared): the attribute not set.
      if (control instanceof SelectFieldElement) {
        table.toggleAttribute(control.name, control.value !== '');

        if (control.value !== '') {
          table.setAttribute(control.name, control.value);
        }
      } else if (control instanceof SwitchElement) {
        table.toggleAttribute(control.name, control.checked);
      }
    });
  }

  #setUpTasks(table: DataTableElement): void {
    let tasks = [...TASKS];

    // The table's source is over the demo's list: a new one after each change (`update()`), then its rows.
    const show = () => {
      controller.update({ source: localSource(tasks, TASK_PAGE) });
      controller.reload();
    };

    const controller: TableController<Task> = createDataTableController<Task>({
      source: localSource(tasks, TASK_PAGE),
      columns: [
        { key: 'title', width: 3 },
        { key: 'owner', width: 2 },
        { key: 'estimate', header: 'Days', align: 'end', width: '5rem' },
      ],
      groupBy: 'status',
      reorder: ({ row, group, after, before }) => {
        const moved = { ...row, status: group ?? row.status };
        const others = tasks.filter((task) => task.id !== row.id);
        const indexOf = (other: Task) => others.findIndex((task) => task.id === other.id);

        // Its place in the list by a neighbor of its group: the row above may be the last one of the group before.
        const index = after?.status === moved.status
          ? indexOf(after) + 1
          : before?.status === moved.status
          ? indexOf(before)
          : others.length;

        // The table shows the move already: only the source follows, for the next load.
        tasks = [...others.slice(0, index), moved, ...others.slice(index)];
        controller.update({ source: localSource(tasks, TASK_PAGE) });
      },
      actions: [
        groupAction('add', (group) => {
          tasks = [...tasks, { id: `t${Date.now()}`, title: 'A new task', status: group.key, owner: '', estimate: 1 }];
          show();
        }, { icon: PLUS_ICON, tip: 'Add a task' }),
        multiRowAction('done', (rows: readonly Task[]) => {
          tasks = tasks.map((task) => (rows.includes(task) ? { ...task, status: 'Done' } : task));
          show();
        }, { label: 'Mark as done' }),
      ],
    });

    table.controller = controller;
  }

  #setUpPlain(table: DataTableElement): void {
    table.controller = createDataTableController({
      source: localSource(EMPLOYEES.slice(0, 12), { search: [] }),
      columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
    });
  }
}

// The cells the demo renders itself: nodes of its own, styled by its own CSS (they stay in the table's light DOM).
function personCell(employee: Employee): HTMLElement {
  const cell = element('span', 'data-table-demo__person');
  const text = element('span', 'data-table-demo__person-text');
  text.append(element('span', '', employee.name), element('span', 'data-table-demo__email', employee.email));
  cell.append(element('span', 'data-table-demo__avatar', initialsOf(employee)), text);

  return cell;
}

function statusCell(employee: Employee): HTMLElement {
  const status = element('span', 'data-table-demo__status', employee.active ? 'Active' : 'Inactive');

  status.toggleAttribute('data-active', employee.active);

  return status;
}

function detailOf(employee: Employee): HTMLElement {
  const list = element('dl', 'data-table-demo__detail');

  list.append(
    element('dt', '', 'Manager'),
    element('dd', '', employee.manager),
    element('dt', '', 'Email'),
    element('dd', '', employee.email),
    element('dt', '', 'Notes'),
    element('dd', '', employee.notes),
  );

  return list;
}

function element(tag: string, className: string, text = ''): HTMLElement {
  const result = document.createElement(tag);

  result.className = className;
  result.textContent = text;

  return result;
}
