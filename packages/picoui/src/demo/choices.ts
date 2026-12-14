import type { FieldOption } from '../main/index.js';

export {
  ANSWERS,
  COUNTRIES,
  DELIVERIES,
  LANGUAGES,
  loadPeople,
  PAGE_SIZES,
  PIZZA_SIZES,
  SKILLS,
  START_TEAM,
  TOPPINGS,
  USERNAME_TAKEN,
};

// The demo's options: made up.

const PAGE_SIZES: readonly FieldOption[] = [10, 25, 50, 100].map((size) => ({
  value: String(size),
  label: `${size} per page`,
}));

const LANGUAGES: readonly FieldOption[] = [
  { value: 'de', label: 'German' },
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'French' },
  { value: 'it', label: 'Italian', description: 'Not offered this year', disabled: true },
  { value: 'es', label: 'Spanish' },
];

const TOPPINGS: readonly FieldOption[] = [
  { value: 'cheese', label: 'Cheese' },
  { value: 'mushrooms', label: 'Mushrooms' },
  { value: 'olives', label: 'Olives' },
  { value: 'truffle', label: 'Truffle', description: 'Sold out', disabled: true },
];

const PIZZA_SIZES: readonly FieldOption[] = [
  { value: 's', label: 'Small' },
  { value: 'm', label: 'Medium' },
  { value: 'l', label: 'Large' },
];

// A filter's three answers (a segmented radio group).
const ANSWERS: readonly FieldOption[] = [
  { value: 'all', label: 'All' },
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
];

const DELIVERIES: readonly FieldOption[] = [
  { value: 'standard', label: 'Standard', description: '3 to 5 days, free' },
  { value: 'express', label: 'Express', description: 'Next day, 9.90' },
  { value: 'pickup', label: 'Pickup', description: 'At the store, from tomorrow' },
];

const COUNTRIES: readonly FieldOption[] = [
  'Austria',
  'Belgium',
  'Denmark',
  'Finland',
  'France',
  'Germany',
  'Ireland',
  'Italy',
  'Netherlands',
  'Norway',
  'Portugal',
  'Spain',
  'Sweden',
  'Switzerland',
].map((label) => ({ value: label.toLowerCase(), label }));

const SKILLS: readonly FieldOption[] = [
  'Accounting',
  'Design',
  'Law',
  'Marketing',
  'Project management',
  'Sales',
  'Software development',
  'Translation',
].map((label) => ({ value: label.toLowerCase().replaceAll(' ', '-'), label }));

const PEOPLE: readonly FieldOption[] = [
  ['Ada Brooks', 'Finance'],
  ['Ben Carter', 'Sales'],
  ['Clara Diaz', 'Engineering'],
  ['David Evans', 'Engineering'],
  ['Emma Fischer', 'Human resources'],
  ['Felix Gray', 'Legal'],
  ['Grace Hall', 'Marketing'],
  ['Henry Iversen', 'Sales'],
  ['Isabel Jones', 'Finance'],
  ['Jane Doe', 'Engineering'],
  ['John Roe', 'Legal'],
].map(([label, department], index) => ({ value: `u${index + 1}`, label: label!, description: department }));

// A made-up server: the people whose name contains the text, after 400 ms; "fail" fails.
function loadPeople(query: string, signal: AbortSignal): Promise<readonly FieldOption[]> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (query.trim().toLowerCase() === 'fail') {
        reject(new Error('The made-up server failed.'));
      } else {
        resolve(PEOPLE.filter((person) => person.label.toLowerCase().includes(query.trim().toLowerCase())));
      }
    }, 400);

    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

// The team's start: a person picked before (the autocomplete needs its label).
const START_TEAM: readonly FieldOption[] = [{ value: 'u10', label: 'Jane Doe' }];

// The made-up form engine's error of the username.
const USERNAME_TAKEN = 'This username is taken.';
