export type { Employee, Task };
export { DEPARTMENTS, EMPLOYEES, STATUSES, TASKS, wait };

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

const DEPARTMENTS = ['Engineering', 'Design', 'Sales', 'Support', 'Finance'];

const STATUSES = ['Backlog', 'In progress', 'Review', 'Done'];

const FIRST_NAMES = ['Ada', 'Ben', 'Clara', 'David', 'Eva', 'Finn', 'Greta', 'Hugo', 'Ines', 'Jonas', 'Kira', 'Liam'];

const LAST_NAMES = [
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
];

const CITIES = ['Berlin', 'Hamburg', 'Munich', 'Cologne', 'Vienna', 'Zurich'];

// Made-up people, the same on every load: each value follows from the index.
const EMPLOYEES: Employee[] = Array.from({ length: 137 }, (_, index) => {
  const first = FIRST_NAMES[index % FIRST_NAMES.length] ?? '';
  const last = LAST_NAMES[(index * 7 + Math.floor(index / 12)) % LAST_NAMES.length] ?? '';
  const month = String((index * 5) % 12 + 1).padStart(2, '0');
  const day = String((index * 11) % 28 + 1).padStart(2, '0');

  return {
    id: `e${index + 1}`,
    name: `${first} ${last}`,
    email: `${first}.${last}@example.com`.toLowerCase(),
    department: DEPARTMENTS[(index * 3) % DEPARTMENTS.length] ?? '',
    city: CITIES[(index * 5) % CITIES.length] ?? '',
    manager: `${FIRST_NAMES[(index + 4) % FIRST_NAMES.length]} ${LAST_NAMES[index % LAST_NAMES.length]}`,
    started: `${2015 + (index * 3) % 11}-${month}-${day}`,
    salary: 42000 + ((index * 1373) % 60) * 1000,
    active: index % 6 !== 0,
    notes: index % 4 === 0
      ? ''
      : `Joined the ${DEPARTMENTS[(index * 3) % DEPARTMENTS.length]} team in ${CITIES[(index * 5) % CITIES.length]}.`,
  };
});

const TASK_TITLES = [
  'Write the release notes',
  'Review the pull requests',
  'Plan the next sprint',
  'Fix the login redirect',
  'Update the dependencies',
  'Draw the new icons',
  'Measure the page load',
  'Interview the candidates',
  'Clean up the backlog',
  'Prepare the demo',
  'Translate the texts',
  'Archive old projects',
];

const TASKS: Task[] = TASK_TITLES.map((title, index) => ({
  id: `t${index + 1}`,
  title,
  status: STATUSES[index % 3] ?? '',
  owner: `${FIRST_NAMES[index % FIRST_NAMES.length]} ${LAST_NAMES[index % LAST_NAMES.length]}`,
  estimate: (index % 5) + 1,
}));

// A made-up server's delay; rejects when the load is aborted meanwhile.
function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);

    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    });
  });
}
