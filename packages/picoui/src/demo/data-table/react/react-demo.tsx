import { StrictMode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

import type {
  DataTableProps,
  RowQuery,
  SavedFilter,
  SavedFilters,
  TableController,
} from '../../../main/react/index.js';
import {
  autocompleteFilter,
  booleanFilter,
  DataTable,
  dateColumnEditor,
  dateRangeFilter,
  generalAction,
  groupAction,
  localPage,
  localSource,
  multiRowAction,
  numberRangeFilter,
  SelectField,
  Switch,
  selectColumnEditor,
  selectFilter,
  singleRowAction,
  textColumnEditor,
  textFilter,
  useDataTableController,
} from '../../../main/react/index.js';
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
} from '../content.js';
import type { Employee, Task } from '../data.js';
import { DEPARTMENTS, EMPLOYEES, TASKS, wait } from '../data.js';
import '../data-table-demo.css';

export { mountDataTableReactDemo };

// The settings of the first table: each a prop of the component.
const SETTINGS = [
  { name: 'density', values: ['normal', 'compact', 'comfortable'] },
  { name: 'layout', values: ['', 'auto', 'table', 'cards'] },
  { name: 'footer', values: ['auto', 'always', 'never'] },
  { name: 'pagerPosition', values: ['footer', 'toolbar'] },
  { name: 'selectionAppearance', values: ['neutral', 'accent'] },
  { name: 'rowActionLook', values: ['icon', 'label', 'iconAndLabel'] },
] as const;

const SWITCHES = ['striped', 'searchable', 'reloadable', 'showTotal'] as const;

type SettingName = (typeof SETTINGS)[number]['name'];

type SwitchName = (typeof SWITCHES)[number];

const START_SETTINGS: Readonly<Record<SettingName, string>> = {
  density: 'normal',
  layout: '',
  footer: 'auto',
  pagerPosition: 'footer',
  selectionAppearance: 'neutral',
  rowActionLook: 'icon',
};

const START_SWITCHES: Readonly<Record<SwitchName, boolean>> = {
  striped: true,
  searchable: true,
  reloadable: true,
  showTotal: true,
};

// The cells the demo renders itself: components of its own, styled by its own CSS.
type EmployeeProps = {
  employee: Employee;
};

function PersonCell({ employee }: EmployeeProps) {
  return (
    <span className="data-table-demo__person">
      <span className="data-table-demo__avatar">{initialsOf(employee)}</span>
      <span className="data-table-demo__person-text">
        <span>{employee.name}</span>
        <span className="data-table-demo__email">{employee.email}</span>
      </span>
    </span>
  );
}

function StatusCell({ employee }: EmployeeProps) {
  return (
    <span className="data-table-demo__status" data-active={employee.active ? '' : undefined}>
      {employee.active ? 'Active' : 'Inactive'}
    </span>
  );
}

function Detail({ employee }: EmployeeProps) {
  return (
    <dl className="data-table-demo__detail">
      <dt>Manager</dt>
      <dd>{employee.manager}</dd>
      <dt>Email</dt>
      <dd>{employee.email}</dd>
      <dt>Notes</dt>
      <dd>{employee.notes}</dd>
    </dl>
  );
}

function Employees() {
  // The made-up server's data: changed by the form and by Delete.
  const employees = useRef<readonly Employee[]>(EMPLOYEES);
  const [lines, setLines] = useState<readonly string[]>([]);
  const [saved, setSaved] = useState<readonly SavedFilter[]>(SAVED_FILTERS);
  const [settings, setSettings] = useState(START_SETTINGS);
  const [switches, setSwitches] = useState(START_SWITCHES);
  const log = useCallback((line: string) => setLines((before) => [line, ...before]), []);

  // The made-up server: every query after a delay; "fail" as the search fails.
  const load = async (query: RowQuery, signal: AbortSignal) => {
    await wait(350, signal);

    if (query.search === 'fail') {
      throw new Error('The made-up server failed.');
    }

    // The filters need no predicates: each one's key is a field of the row, matched by the shape of its value.
    return localPage(employees.current, query, { search: ['name', 'email', 'city'] });
  };

  const remove = (rows: readonly Employee[]) => {
    employees.current = employees.current.filter((employee) => !rows.includes(employee));
    log(`Deleted ${rows.map((employee) => employee.name).join(', ')}`);
    controller.reload();
  };

  // The table's parts, made on every render: the hook takes what changed.
  const controller: TableController<Employee> = useDataTableController<Employee>({
    source: load,
    title: 'Employees',
    subtitle: SUBTITLE,
    defaultSort: { key: 'name', direction: 'asc' },
    columns: [
      {
        key: 'name',
        sortable: true,
        width: 2,
        render: (employee) => <PersonCell employee={employee} />,
        edit: textColumnEditor(),
      },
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
      {
        key: 'active',
        header: 'Status',
        width: '7rem',
        hideable: true,
        render: (employee) => <StatusCell employee={employee} />,
      },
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
    renderDetail: (employee) => (employee.notes === '' ? null : <Detail employee={employee} />),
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

      employees.current = employees.current.map((each) => (each.id === employee.id ? draft : each));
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

      employees.current = [created, ...employees.current];
      log(`Created ${created.name}`);

      return created;
    },
  });

  useEffect(() => controller.onSelectionChange((rows) => log(`Selected: ${rows.length}`)), [controller, log]);

  // Saved filters, stored by the demo in memory.
  const savedFilters = useMemo<SavedFilters>(() => ({
    items: saved,
    sharing: true,
    save: async (name, filters, { shared }) => {
      await wait(300);

      if (saved.some((item) => item.name === name)) {
        throw new Error(`"${name}" exists already.`);
      }

      setSaved([...saved, { id: `own-${Date.now()}`, name, filters, shared }]);
    },
    remove: (id) => setSaved(saved.filter((item) => item.id !== id)),
    setShared: (id, shared) => setSaved(saved.map((item) => (item.id === id ? { ...item, shared } : item))),
  }), [saved]);

  // A select without a value (cleared): the prop not set.
  const look = Object.fromEntries(
    Object.entries(settings).filter(([, value]) => value !== ''),
  ) as Partial<DataTableProps<Employee>>;

  return (
    <section className="ui-stack" data-view="employees" data-label="Employees">
      <p className="ui-note">
        <code>DataTable</code> with a <code>controller</code>{' '}
        (<code>useDataTableController()</code>): a made-up server (a delay; search, sorting, filters and paging in the
        source), row details, a column group, hideable and resizable columns, actions (the toolbar, the rows, a
        selection, the context menu; a double click edits), the filter drawer with saved filters, and editing a row in a
        form (<code>saveRow</code>,{' '}
        <code>createRow</code>). The settings are the component's props. The name, the status and the details are React
        components.
      </p>
      <div className="data-table-demo__settings">
        {SETTINGS.map(({ name, values }) => (
          <SelectField
            key={name}
            className="ui-demo__setting"
            label={name}
            placeholder="(not set)"
            required={values[0] !== ''}
            options={values.filter((value) => value !== '').map((value) => ({ value, label: value }))}
            value={settings[name]}
            onChange={([value]) =>
              setSettings({ ...settings, [name]: value ?? '' })}
          />
        ))}
        {SWITCHES.map((name) => (
          <Switch
            key={name}
            label={name}
            checked={switches[name]}
            onChange={(checked) => setSwitches({ ...switches, [name]: checked })}
          />
        ))}
      </div>
      <DataTable
        className="data-table-demo__table"
        controller={controller}
        savedFilters={savedFilters}
        {...look}
        {...switches}
      />
      <output className="ui-result data-table-demo__log">{lines.join('\n')}</output>
    </section>
  );
}

function Tasks() {
  const [tasks, setTasks] = useState<readonly Task[]>(TASKS);

  // A changed list whose rows the table does not show yet (a new task, a new status): loaded once the list is the
  // table's source.
  const stale = useRef(false);

  const show = (next: readonly Task[]) => {
    stale.current = true;
    setTasks(next);
  };

  // The table's source is over the demo's list: a new one after each change.
  const source = useMemo(() => localSource(tasks, TASK_PAGE), [tasks]);

  const controller = useDataTableController<Task>({
    source,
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
      setTasks([...others.slice(0, index), moved, ...others.slice(index)]);
    },
    actions: [
      groupAction('add', (group) => {
        show([...tasks, { id: `t${Date.now()}`, title: 'A new task', status: group.key, owner: '', estimate: 1 }]);
      }, { icon: PLUS_ICON, tip: 'Add a task' }),
      multiRowAction('done', (rows: readonly Task[]) => {
        show(tasks.map((task) => (rows.includes(task) ? { ...task, status: 'Done' } : task)));
      }, { label: 'Mark as done' }),
    ],
  });

  // After the hook gave the table the new source (`source` only says when).
  useEffect(() => {
    if (stale.current && source !== undefined) {
      stale.current = false;
      controller.reload();
    }
  }, [controller, source]);

  return (
    <section className="ui-stack" data-view="tasks" data-label="Tasks">
      <p className="ui-note">
        Rows in groups (<code>groupBy</code>, collapsible;{' '}
        <code>selectableGroups</code>: a checkbox per group), moved by their handle or with Alt+ArrowUp and
        Alt+ArrowDown, also into another group (<code>reorder</code>); a group action adds a task to its group (the
        changed list as a new source: the hook takes it on the next render). A fixed list (<code>localSource()</code>
        {' '}
        with <code>groupBy</code> and{' '}
        <code>groupOrder</code>: it keeps the groups together, in the statuses' order, the empty one too), all on one
        page.
      </p>
      <DataTable
        className="data-table-demo__table--auto"
        controller={controller}
        selectableGroups
        footer="never"
        pageSize={100}
      />
    </section>
  );
}

const PLAIN_SOURCE = localSource(EMPLOYEES.slice(0, 12), { search: [] });

function Plain() {
  const controller = useDataTableController<Employee>({
    source: PLAIN_SOURCE,
    columns: [{ key: 'name' }, { key: 'department' }, { key: 'city' }],
  });

  return (
    <section className="ui-stack" data-view="plain" data-label="Plain">
      <p className="ui-note">
        The least a table needs: a source and columns. No toolbar, no selection; the headers come from the keys.
      </p>
      <DataTable className="data-table-demo__table--auto" controller={controller} pageSize={5} />
    </section>
  );
}

// Renders the React demo into the container: its tables take the theme and the texts of the provider element around
// it. Returns the unmount.
function mountDataTableReactDemo(container: Element): () => void {
  const root = createRoot(container);

  root.render(
    <StrictMode>
      <Employees />
      <Tasks />
      <Plain />
    </StrictMode>,
  );

  return () => root.unmount();
}
