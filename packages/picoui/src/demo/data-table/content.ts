import type { SavedFilter } from '../../main/index.js';
import type { Employee } from './data.js';
import { DEPARTMENTS, EMPLOYEES, STATUSES, wait } from './data.js';

export {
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
};

// What both sides of the data table's demo share (the custom element's and the React component's): they show the
// same tables.

// Icons as CSS images (the table draws an action's icon as a mask: only its shape counts).
const svgUrl = (shape: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>${shape}</svg>`,
    )
  }")`;

const EDIT_ICON = svgUrl(`<path d='M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4'/>`);
const PLUS_ICON = svgUrl(`<path d='M12 5v14M5 12h14'/>`);
const TRASH_ICON = svgUrl(
  `<path d='M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12M9 7v-3h6v3'/>`,
);
const MAIL_ICON = svgUrl(`<rect x='3' y='5' width='18' height='14' rx='2'/><path d='M3 7l9 6l9 -6'/>`);
const DOTS_ICON = svgUrl(`<path d='M12 5v.01M12 12v.01M12 19v.01'/>`);
const DOWNLOAD_ICON = svgUrl(`<path d='M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2M7 11l5 5l5 -5M12 4v12'/>`);

const SUBTITLE = 'A made-up server: 350 ms per load. Search for "fail" to see a failed load.';

// The tasks' pages: their groups in the statuses' order, also the empty ones (a task can be moved there).
const TASK_PAGE = { search: ['title'], groupBy: 'status', groupOrder: STATUSES } as const;

// The saved filters the demo starts with: a colleague's (shared, not removable) and the user's own.
const SAVED_FILTERS: readonly SavedFilter[] = [
  {
    id: 'engineers',
    name: 'Engineering in 2020',
    owner: 'Ada Abel',
    shared: true,
    removable: false,
    filters: { department: ['Engineering'], started: { from: '2020-01-01', to: '2020-12-31' } },
  },
  { id: 'inactive', name: 'Inactive', filters: { active: false } },
];

// The managers whose names contain the typed text, after a short delay.
async function loadManagers(query: string, signal: AbortSignal) {
  await wait(250, signal);

  const names = [...new Set(EMPLOYEES.map((employee) => employee.manager))].sort();

  return names
    .filter((name) => name.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 20)
    .map((name) => ({ value: name, label: name }));
}

function newEmployee(): Employee {
  return {
    id: '',
    name: '',
    email: '',
    department: DEPARTMENTS[0] ?? '',
    city: '',
    manager: '',
    started: new Date().toISOString().slice(0, 10),
    salary: 50000,
    active: true,
    notes: '',
  };
}

function initialsOf(employee: Employee): string {
  return employee.name.split(' ').map((part) => part.charAt(0)).join('');
}

function formatDate(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(document.documentElement.lang || 'en-US', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
}

function formatMoney(amount: number): string {
  return amount.toLocaleString(document.documentElement.lang || 'en-US', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  });
}
