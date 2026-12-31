import type { RowPage, RowQuery } from '../../../main/index.js';
import { localPage } from '../../../main/index.js';

export type { Employee, Task };
export { departments, employees, loadEmployees, newEmployee, peopleById, searchPeople, statuses, tasks };

type Employee = {
  id: string;
  name: string;
  email: string;
  department: string;
  city: string;
  manager: string;
  started: string;
  salary: number;
  active: boolean;
  notes: string;
};

type Task = { id: string; title: string; status: string; owner: string; estimate: number };

const departments = ['Engineering', 'Design', 'Sales', 'Support', 'Finance'] as const;

const statuses = ['Backlog', 'In progress', 'Review', 'Done'] as const;

const firstNames = [
  'Ada',
  'Ben',
  'Clara',
  'David',
  'Eva',
  'Finn',
  'Greta',
  'Hugo',
  'Ines',
  'Jonas',
  'Kira',
  'Liam',
] as const;

const lastNames = [
  'Abel',
  'Brandt',
  'Conrad',
  'Dietz',
  'Engel',
  'Frank',
  'Graf',
  'Hahn',
  'Jung',
  'Keller',
  'Lorenz',
  'Maurer',
] as const;

const cities = ['Berlin', 'Hamburg', 'Munich', 'Cologne', 'Vienna', 'Zurich'] as const;

// Made-up people, the same on every load: each value follows from the index.
const employees: readonly Employee[] = Array.from({ length: 137 }, (_, index) => {
  const first = firstNames[index % firstNames.length] ?? '';
  const last = lastNames[(index * 7 + Math.floor(index / 12)) % lastNames.length] ?? '';
  const month = String((index * 5) % 12 + 1).padStart(2, '0');
  const day = String((index * 11) % 28 + 1).padStart(2, '0');

  return {
    id: `e${index + 1}`,
    name: `${first} ${last}`,
    email: `${first}.${last}@example.com`.toLowerCase(),
    department: departments[(index * 3) % departments.length] ?? '',
    city: cities[(index * 5) % cities.length] ?? '',
    manager: `${firstNames[(index + 4) % firstNames.length]} ${lastNames[index % lastNames.length]}`,
    started: `${2015 + (index * 3) % 11}-${month}-${day}`,
    salary: 42000 + ((index * 1373) % 60) * 1000,
    active: index % 6 !== 0,
    notes: index % 4 === 0
      ? ''
      : `Joined the ${departments[(index * 3) % departments.length]} team in ${cities[(index * 5) % cities.length]}.`,
  };
});

const titles = [
  'Write the release notes',
  'Review the pull requests',
  'Plan the next sprint',
  'Fix the login redirect',
  'Update the dependencies',
  'Draw the new icons',
  'Measure the page load',
  'Interview the candidates',
  'Clean up the backlog',
  'Prepare the explorer',
  'Translate the texts',
  'Archive old projects',
] as const;

const tasks: readonly Task[] = titles.map((title, index) => ({
  id: `t${index + 1}`,
  title,
  status: statuses[index % 3] ?? '',
  owner: `${firstNames[index % firstNames.length]} ${lastNames[index % lastNames.length]}`,
  estimate: (index % 5) + 1,
}));

// The start values of a new employee.
function newEmployee(): Employee {
  return {
    id: crypto.randomUUID(),
    name: '',
    email: '',
    department: departments[0],
    city: '',
    manager: '',
    started: '2026-01-01',
    salary: 50000,
    active: true,
    notes: '',
  };
}

const ANSWER_MS = 350;

// A made-up server: a page of the employees after a moment; a search for "fail" fails.
async function loadEmployees(query: RowQuery, signal: AbortSignal): Promise<RowPage<Employee>> {
  await new Promise((resolve) => setTimeout(resolve, ANSWER_MS));
  signal.throwIfAborted();

  if (query.search === 'fail') {
    throw new Error('The server did not answer.');
  }

  return localPage(employees, query, { search: ['name', 'email', 'city'] });
}

const personOf = ({ id, name }: Employee) => ({ value: id, label: name });

// The made-up server's people as options: those a typed text finds, and those of the given ids.
async function searchPeople(query: string) {
  return employees.filter(({ name }) => name.toLowerCase().includes(query.toLowerCase())).slice(0, 20).map(personOf);
}

async function peopleById(ids: readonly string[]) {
  return employees.filter(({ id }) => ids.includes(id)).map(personOf);
}
